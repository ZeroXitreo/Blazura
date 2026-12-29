function resolveGraph(id: string): Graph | undefined {
    const container = document.getElementById(id) as HTMLElement | null;
    if (!container) return undefined;
    const instance = (container as any).Graph as Graph | undefined;
    if (!instance) {
        const created = new Graph();
        (container as any).Graph = created;
        created.initialize(container);
        return created;
    }
    return instance;
}

var animateGraph = function (id: string, previousPoints: number[], newPoints: number[], yAxisLabels: boolean = true, xAxisLabels: boolean = true, labels: string[] = [], hoverLabels: string[] = [], valueLabels: string[] = [], axisValueLabels: string[] = []) {
    const instance = resolveGraph(id);
    if (instance) instance.animate(previousPoints, newPoints, yAxisLabels, xAxisLabels, labels, hoverLabels, valueLabels, axisValueLabels);
}

var fitGraph = function (id: string, points: number[], yAxisLabels: boolean = true, xAxisLabels: boolean = true, labels: string[] = [], hoverLabels: string[] = [], valueLabels: string[] = [], axisValueLabels: string[] = []) {
    const instance = resolveGraph(id);
    if (instance) instance.fit(points, yAxisLabels, xAxisLabels, labels, hoverLabels, valueLabels, axisValueLabels);
}

class Graph implements IClassBringer {
    private container: HTMLElement = undefined!;
    private points: number[] = [];
    private yAxisLabels: boolean = true;
    private xAxisLabels: boolean = true;
    private labels: string[] = [];
    private hoverLabels: string[] = [];
    private valueLabels: string[] = [];
    private axisValueLabels: string[] = [];
    private hoverPoints: number[] = [];
    private hoverPlotWidth: number = 0;
    private hoverPlotHeight: number = 0;
    private hoverAttached: boolean = false;
    private animationHandle: number | undefined;
    private resizeObserver: ResizeObserver | undefined;
    private static SideMargin = 30;
    private static TopMargin = 48;
    private static BottomMargin = 48;
    private static SmallBottomMargin = 2;

    private static MaxYTickCount = 8;
    private static MaxXTickCount = 12;

    private static XLabelGap = 24;

    private static YLabelGap = 50;

    private static TickFontSize = 14;

    private static HoverRadius = 4;
    private static HoverGap = 15;

    initialize(container: HTMLElement) {
        this.container = container;
        this.attachHover();

        if (typeof ResizeObserver !== "undefined" && !this.resizeObserver) {
            this.resizeObserver = new ResizeObserver(() => this.onResize());
            this.resizeObserver.observe(container);
        }
    }

    private onResize() {
        if (this.animationHandle !== undefined) return;
        if (!this.points || this.points.length < 2) return;
        const svg = Graph.getSvg(this.container);
        if (!svg) return;
        this.applyFit(svg, this.points, this.yAxisLabels, this.xAxisLabels, this.labels, this.hoverLabels);
    }

    static getSvg(container: HTMLElement): SVGSVGElement | null {
        return container.querySelector("svg") as SVGSVGElement | null;
    }

    private storeState(points: number[], yAxisLabels: boolean, xAxisLabels: boolean, labels: string[], hoverLabels: string[], valueLabels: string[], axisValueLabels: string[]) {
        this.points = points;
        this.yAxisLabels = yAxisLabels;
        this.xAxisLabels = xAxisLabels;
        this.labels = labels;
        this.hoverLabels = hoverLabels;
        this.valueLabels = valueLabels;
        this.axisValueLabels = axisValueLabels;
    }

    static plotDimensions(container: HTMLElement, showXAxis: boolean): { plotWidth: number, plotHeight: number, bottom: number, containerWidth: number, containerHeight: number } {
        var containerWidth = container.clientWidth;
        var containerHeight = container.clientHeight;
        var bottom = showXAxis ? Graph.BottomMargin : Graph.SmallBottomMargin;
        return {
            plotWidth: containerWidth + 2 * Graph.SideMargin,
            plotHeight: Math.max(1, containerHeight - Graph.TopMargin - bottom),
            bottom: bottom,
            containerWidth: containerWidth,
            containerHeight: containerHeight
        };
    }

    fit(points: number[], yAxisLabels: boolean = true, xAxisLabels: boolean = true, labels: string[] = [], hoverLabels: string[] = [], valueLabels: string[] = [], axisValueLabels: string[] = []) {
        if (!this.container || !points || points.length < 2) return;

        const svg = Graph.getSvg(this.container);
        if (!svg) return;

        this.storeState(points, yAxisLabels, xAxisLabels, labels, hoverLabels, valueLabels, axisValueLabels);
        this.applyFit(svg, points, yAxisLabels, xAxisLabels, labels, hoverLabels);
        this.attachHover();
    }

    applyFit(svg: SVGSVGElement, points: number[], yAxisLabels: boolean = true, xAxisLabels: boolean = true, labels: string[] = [], hoverLabels: string[] = []) {
        var showYAxis = Graph.resolveYLabels(yAxisLabels, this.container.clientHeight);
        var showXAxis = Graph.resolveXLabels(xAxisLabels, this.container.clientWidth, labels, points.length);

        var dimensions = Graph.plotDimensions(this.container, showXAxis);
        if (dimensions.containerWidth <= 0 || dimensions.containerHeight <= 0) return;

        var plotWidth = dimensions.plotWidth;
        var plotHeight = dimensions.plotHeight;
        var bottom = dimensions.bottom;
        svg.setAttribute("viewBox",
            `-${Graph.SideMargin} -${Graph.TopMargin} ${Graph.format(plotWidth)} ${Graph.format(plotHeight + Graph.TopMargin + bottom)}`);

        var fadeGradient = svg.querySelector(".graph-fade-gradient") as SVGElement | null;
        if (fadeGradient) {
            fadeGradient.setAttribute("x1", Graph.format(-Graph.SideMargin + Graph.HoverRadius));
            fadeGradient.setAttribute("x2", Graph.format(plotWidth - Graph.SideMargin - Graph.HoverRadius));
        }
        Graph.resetDimClips(svg, plotWidth, plotHeight);
        Graph.clearDotMask(svg);

        this.applyPoints(svg, points, plotWidth, plotHeight, showYAxis, showXAxis, dimensions.containerWidth, dimensions.containerHeight, labels, hoverLabels);
    }

    private attachHover() {
        if (this.hoverAttached) return;
        this.hoverAttached = true;
        this.container.addEventListener("mousemove", (event: MouseEvent) => {
            this.showHover(event);
        });
        this.container.addEventListener("mouseleave", () => {
            this.hideHover();
        });
    }

    private showHover(event: MouseEvent) {
        if (!this.hoverPoints || this.hoverPoints.length < 2) return;
        var rect = this.container.getBoundingClientRect();
        if (rect.width <= 0) return;
        var xViewBox = -Graph.SideMargin + (event.clientX - rect.left) / rect.width * this.hoverPlotWidth;
        var bestIndex = 0;
        var bestDistance = Infinity;
        for (var i = 0; i < this.hoverPoints.length; i++) {
            var pointX = Graph.pointX(i, this.hoverPoints.length, this.hoverPlotWidth);
            var distance = Math.abs(xViewBox - pointX);
            if (distance < bestDistance) {
                bestDistance = distance;
                bestIndex = i;
            }
        }
        var svg = Graph.getSvg(this.container);
        if (!svg) return;
        Graph.updateHover(svg, bestIndex, this.hoverPoints, this.hoverPlotWidth, this.hoverPlotHeight, this.labels, this.hoverLabels, this.valueLabels);
    }

    private hideHover() {
        var svg = Graph.getSvg(this.container);
        if (!svg) return;
        var group = svg.querySelector(".graph-hover") as SVGGElement | null;
        if (group) group.setAttribute("display", "none");
        if (this.hoverPlotWidth > 0) Graph.resetDimClips(svg, this.hoverPlotWidth, this.hoverPlotHeight);
        Graph.clearDotMask(svg);
    }

    static setDotMask(svg: SVGSVGElement, x: number, y: number, radius: number) {
        var holes = svg.querySelectorAll(".graph-hover-mask-hole") as NodeList | null;
        if (holes) {
            holes.forEach((hole: Node) => {
                var circle = hole as SVGCircleElement;
                circle.setAttribute("cx", Graph.format(x));
                circle.setAttribute("cy", Graph.format(y));
                circle.setAttribute("r", Graph.format(radius));
            });
        }
        var gradient = svg.querySelector(".graph-hole-gradient") as SVGElement | null;
        if (gradient) {
            gradient.setAttribute("cx", Graph.format(x));
            gradient.setAttribute("cy", Graph.format(y));
            gradient.setAttribute("r", Graph.format(radius));
        }
    }

    static clearDotMask(svg: SVGSVGElement) {
        Graph.setDotMask(svg, 0, 0, 0);
    }

    static setClip(svg: SVGSVGElement, selector: string, leftEdge: number, rightEdge: number, plotHeight: number) {
        var clip = svg.querySelector(selector) as SVGRectElement | null;
        if (!clip) return;
        clip.setAttribute("x", Graph.format(leftEdge));
        clip.setAttribute("y", Graph.format(-Graph.TopMargin));
        clip.setAttribute("width", Graph.format(Math.max(0, rightEdge - leftEdge)));
        clip.setAttribute("height", Graph.format(plotHeight + Graph.TopMargin));
    }

    static resetDimClips(svg: SVGSVGElement, plotWidth: number, plotHeight: number) {
        var rightEdge = plotWidth - Graph.SideMargin;
        var lineDimPath = svg.querySelector(".graph-line-dim-path") as SVGPathElement | null;
        if (lineDimPath) lineDimPath.setAttribute("display", "none");
        var gradientDimPath = svg.querySelector(".graph-gradient-dim-path") as SVGPathElement | null;
        if (gradientDimPath) gradientDimPath.setAttribute("display", "none");
        Graph.setClip(svg, ".graph-line-dim-clip", rightEdge, rightEdge, plotHeight);
        Graph.setClip(svg, ".graph-gradient-dim-clip", rightEdge, rightEdge, plotHeight);
        Graph.setClip(svg, ".graph-line-clip", -Graph.SideMargin, rightEdge, plotHeight);
        Graph.setClip(svg, ".graph-gradient-clip", -Graph.SideMargin, rightEdge, plotHeight);
    }

    static updateHover(svg: SVGSVGElement, index: number, points: number[], plotWidth: number, plotHeight: number, labels: string[] = [], hoverLabels: string[] = [], valueLabels: string[] = []) {
        var group = svg.querySelector(".graph-hover") as SVGGElement | null;
        if (!group || index < 0 || index >= points.length) return;
        var x = Graph.pointX(index, points.length, plotWidth);
        var y = Graph.getCyFromPoint(points, points[index], plotHeight);
        var line = group.querySelector(".graph-hover-line") as SVGLineElement | null;
        if (line) {
            line.setAttribute("x1", Graph.format(x));
            line.setAttribute("x2", Graph.format(x));
            line.setAttribute("y1", Graph.format(-Graph.TopMargin));
            line.setAttribute("y2", Graph.format(plotHeight));
        }
        var lineGradient = svg.querySelector(".graph-line-gradient") as SVGElement | null;
        if (lineGradient) {
            lineGradient.setAttribute("y1", Graph.format(-Graph.TopMargin));
            lineGradient.setAttribute("y2", Graph.format(plotHeight));
        }
        Graph.setDotMask(svg, x, y, Graph.HoverRadius + Graph.HoverGap);
        var point = group.querySelector(".graph-hover-point") as SVGCircleElement | null;
        if (point) {
            point.setAttribute("cx", Graph.format(x));
            point.setAttribute("cy", Graph.format(y));
            point.setAttribute("r", Graph.format(Graph.HoverRadius));
        }
        var xLabel = group.querySelector(".graph-hover-x-label") as SVGTextElement | null;
        var yLabel = group.querySelector(".graph-hover-y-label") as SVGTextElement | null;
        if (xLabel || yLabel) {
            var topY = -Graph.TopMargin / 2 + Graph.TickFontSize / 2;
            var xText = hoverLabels && index < hoverLabels.length && hoverLabels[index] ? hoverLabels[index] : (labels && index < labels.length && labels[index] ? labels[index] : `${index}`);
            var yText = valueLabels && index < valueLabels.length && valueLabels[index] ? valueLabels[index] : Graph.formatFull(points[index]);
            var charWidth = Graph.TickFontSize * 0.6;
            var xWidth = xText.length * charWidth;
            var yWidth = yText.length * charWidth;
            var anchors = Graph.hoverLabelAnchors(x, xWidth, yWidth, plotWidth);
            var xAnchor = anchors.xAnchor;
            var yAnchor = anchors.yAnchor;
            if (xLabel) {
                xLabel.textContent = xText;
                xLabel.setAttribute("x", Graph.format(xAnchor));
                xLabel.setAttribute("y", Graph.format(topY));
                xLabel.setAttribute("font-size", Graph.format(Graph.TickFontSize));
                xLabel.setAttribute("text-anchor", "start");
            }
            if (yLabel) {
                yLabel.textContent = yText;
                yLabel.setAttribute("x", Graph.format(yAnchor));
                yLabel.setAttribute("y", Graph.format(topY));
                yLabel.setAttribute("font-size", Graph.format(Graph.TickFontSize));
                yLabel.setAttribute("text-anchor", "end");
            }
        }
        Graph.setClip(svg, ".graph-gradient-clip", -Graph.SideMargin, x, plotHeight);
        Graph.setClip(svg, ".graph-line-clip", -Graph.SideMargin, x, plotHeight);
        var gradientDimPath = svg.querySelector(".graph-gradient-dim-path") as SVGPathElement | null;
        if (gradientDimPath) {
            gradientDimPath.removeAttribute("display");
            Graph.setClip(svg, ".graph-gradient-dim-clip", x, plotWidth - Graph.SideMargin, plotHeight);
        }
        var dimPath = svg.querySelector(".graph-line-dim-path") as SVGPathElement | null;
        if (dimPath) {
            dimPath.removeAttribute("display");
            Graph.setClip(svg, ".graph-line-dim-clip", x, plotWidth - Graph.SideMargin, plotHeight);
        }
        group.removeAttribute("display");
    }

    static hoverLabelAnchors(x: number, xWidth: number, yWidth: number, plotWidth: number): { xAnchor: number, yAnchor: number } {
        var lineGap = 6;
        var textGap = 12;
        var leftEdge = x - lineGap - yWidth;
        var rightEdge = x + lineGap + xWidth;
        var rightBound = plotWidth - Graph.SideMargin;
        var leftBound = -Graph.SideMargin;
        if (leftEdge >= leftBound && rightEdge <= rightBound) {
            return { xAnchor: x + lineGap, yAnchor: x - lineGap };
        }
        var movedRightRight = x + lineGap + yWidth + textGap + xWidth;
        var movedLeftLeft = x - lineGap - textGap - xWidth - yWidth;
        if (movedRightRight <= rightBound) {
            return { xAnchor: x + lineGap + yWidth + textGap, yAnchor: x + lineGap + yWidth };
        }
        if (movedLeftLeft >= leftBound) {
            return { xAnchor: x - lineGap - xWidth, yAnchor: x - lineGap - textGap - xWidth };
        }
        var span = yWidth + 2 * lineGap + xWidth;
        var shift = (leftBound + (plotWidth - span) / 2) - leftEdge;
        return { xAnchor: x + lineGap + shift, yAnchor: x - lineGap + shift };
    }

    animate(previousPoints: number[], newPoints: number[], yAxisLabels: boolean = true, xAxisLabels: boolean = true, labels: string[] = [], hoverLabels: string[] = [], valueLabels: string[] = [], axisValueLabels: string[] = []) {
        if (!this.container) return;

        const svg = Graph.getSvg(this.container);
        if (!svg) return;

        if (!previousPoints || previousPoints.length < 2 || !newPoints || newPoints.length < 2) return;

        this.storeState(newPoints, yAxisLabels, xAxisLabels, labels, hoverLabels, valueLabels, axisValueLabels);
        this.attachHover();
        var showYAxis = Graph.resolveYLabels(yAxisLabels, this.container.clientHeight);
        var showXAxis = Graph.resolveXLabels(xAxisLabels, this.container.clientWidth, labels, newPoints.length);
        var dimensions = Graph.plotDimensions(this.container, showXAxis);
        var plotWidth = dimensions.plotWidth;
        var plotHeight = dimensions.plotHeight;
        var containerWidth = dimensions.containerWidth;
        var containerHeight = dimensions.containerHeight;

        if (this.animationHandle !== undefined) {
            cancelAnimationFrame(this.animationHandle);
        }

        var start = performance.now();

        var step = (now: number) => {
            var t = Math.min(1, (now - start) / 400);
            var eased = Graph.easeInOutCubic(t);
            var current = Graph.interpolate(previousPoints, newPoints, eased);
            this.applyPoints(svg, current, plotWidth, plotHeight, showYAxis, showXAxis, containerWidth, containerHeight, labels, hoverLabels);

            if (t < 1) {
                this.animationHandle = requestAnimationFrame(step);
            } else {
                this.animationHandle = undefined;
                this.applyFit(svg, newPoints, yAxisLabels, xAxisLabels, labels, hoverLabels);
            }
        };

        this.animationHandle = requestAnimationFrame(step);
    }

    static resolveYLabels(enabled: boolean, containerHeight: number): boolean {
        if (!enabled) return false;
        return containerHeight >= 2 * (Graph.TickFontSize + Graph.YLabelGap);
    }

    static resolveXLabels(enabled: boolean, containerWidth: number, labels: string[], pointCount: number): boolean {
        if (!enabled) return false;
        var maxLabelWidth = 0;
        for (var k = 0; k < pointCount; k++) {
            maxLabelWidth = Math.max(maxLabelWidth, Graph.labelAt(labels, k).length * Graph.TickFontSize * 0.6);
        }
        return containerWidth >= maxLabelWidth + Graph.XLabelGap;
    }

    private applyPoints(svg: SVGSVGElement, points: number[], plotWidth: number, plotHeight: number, showYAxis: boolean = true, showXAxis: boolean = true, containerWidth: number = 0, containerHeight: number = 0, labels: string[] = [], hoverLabels: string[] = []) {
        this.hoverPoints = points;
        this.hoverPlotWidth = plotWidth;
        this.hoverPlotHeight = plotHeight;
        var path = Graph.getPath(points, plotWidth, plotHeight);
        var cleanPath = Graph.generateCleanPath(path);
        var closedPath = Graph.generateClosedPathForGradient(path, plotHeight);

        var linePath = svg.querySelector(".graph-line-path") as SVGPathElement | null;
        if (linePath) linePath.setAttribute("d", cleanPath);

        var dimPath = svg.querySelector(".graph-line-dim-path") as SVGPathElement | null;
        if (dimPath) dimPath.setAttribute("d", cleanPath);

        var gradientPath = svg.querySelector(".graph-gradient-path") as SVGPathElement | null;
        if (gradientPath) gradientPath.setAttribute("d", closedPath);

        var gradientDimPath = svg.querySelector(".graph-gradient-dim-path") as SVGPathElement | null;
        if (gradientDimPath) gradientDimPath.setAttribute("d", closedPath);

        var yTicksGroup = svg.querySelector(".graph-y-ticks") as SVGGElement | null;
        if (yTicksGroup) {
            Graph.clearTicks(yTicksGroup);
            if (showYAxis) Graph.drawYAxisTicks(yTicksGroup, points, plotWidth, plotHeight, showXAxis, containerHeight, this.axisValueLabels);
        }
        var xTicksGroup = svg.querySelector(".graph-x-ticks") as SVGGElement | null;
        if (xTicksGroup) {
            Graph.clearTicks(xTicksGroup);
            if (showXAxis && points.length > 2) Graph.drawXAxisTicks(xTicksGroup, points, plotWidth, plotHeight, labels);
        }
    }

    static range(points: number[]): { min: number, max: number } {
        return { min: Math.min(0, ...points), max: Math.max(0, ...points) };
    }

    static labelAt(labels: string[], index: number): string {
        return labels && index < labels.length && labels[index] ? labels[index] : Graph.format(index);
    }

    static drawYAxisTicks(group: SVGGElement, points: number[], plotWidth: number, plotHeight: number, showXAxis: boolean, containerHeight: number, axisValueLabels: string[] = []) {
        Graph.clearTicks(group);
        var bounds = Graph.range(points);
        var min = bounds.min;
        var max = bounds.max;
        var tickCount = max === min ? 1 : Math.min(Graph.MaxYTickCount, Math.max(2, Math.floor(containerHeight / (Graph.TickFontSize + Graph.YLabelGap))));
        var bottom = showXAxis ? Graph.BottomMargin : Graph.SmallBottomMargin;
        var start = (tickCount - 1) * tickCount / 2;
        for (var i = 0; i < tickCount; i++) {
            var value = tickCount === 1 ? min : min + (max - min) * i / (tickCount - 1);
            var cy = Graph.getCyFromPoint(points, value, plotHeight);
            var clampedY = Math.max(-Graph.TopMargin + Graph.TickFontSize / 2, Math.min(cy, plotHeight + bottom - Graph.TickFontSize / 2));
            var label = axisValueLabels && start + i < axisValueLabels.length ? axisValueLabels[start + i] : Graph.formatCompact(value);
            group.appendChild(Graph.createAxisTick(label, plotWidth - Graph.SideMargin - 2, clampedY, "end"));
        }
    }

    static drawXAxisTicks(group: SVGGElement, points: number[], plotWidth: number, plotHeight: number, labels: string[]) {
        Graph.clearTicks(group);
        var maxLabelWidth = 0;
        for (var k = 0; k < points.length; k++) {
            maxLabelWidth = Math.max(maxLabelWidth, Graph.labelAt(labels, k).length * Graph.TickFontSize * 0.6);
        }
        var spacingNeeded = maxLabelWidth + Graph.XLabelGap;
        var maxBySpace = spacingNeeded > 0 ? Math.max(1, Math.floor(plotWidth / spacingNeeded)) : points.length - 2;
        var interiorCount = points.length - 2;
        var tickCount = Math.max(1, Math.min(interiorCount, Math.min(Graph.MaxXTickCount, maxBySpace)));

        var candidates: number[] = [];
        for (var index = 1; index < points.length - 1; index++) {
            var textWidth = Graph.labelAt(labels, index).length * Graph.TickFontSize * 0.6;
            var pointX = Graph.pointX(index, points.length, plotWidth);
            if (pointX >= -Graph.SideMargin + textWidth / 2 && pointX <= plotWidth - Graph.SideMargin - textWidth / 2) {
                candidates.push(index);
            }
        }

        if (candidates.length === 0) {
            var middleIndex = Math.floor(points.length / 2);
            group.appendChild(Graph.createAxisTick(Graph.labelAt(labels, middleIndex), -Graph.SideMargin + plotWidth / 2, plotHeight + 28, "middle"));
            return;
        }

        var count = Math.min(tickCount, candidates.length);
        for (var i = 0; i < count; i++) {
            var index = count === 1 ? candidates[Math.floor(candidates.length / 2)]
                : candidates[Math.round(i * (candidates.length - 1) / (count - 1))];
            group.appendChild(Graph.createAxisTick(Graph.labelAt(labels, index), Graph.pointX(index, points.length, plotWidth), plotHeight + 28, "middle"));
        }
    }

    static clearTicks(group: SVGGElement) {
        while (group.firstChild) group.removeChild(group.firstChild);
    }

    static createAxisTick(textContent: string, x: number, y: number, textAnchor: string, fontSize: number = Graph.TickFontSize): SVGTextElement {
        var tick = document.createElementNS("http://www.w3.org/2000/svg", "text") as SVGTextElement;
        tick.setAttribute("x", Graph.format(x));
        tick.setAttribute("y", Graph.format(y));
        tick.setAttribute("dy", "0.35em");
        tick.setAttribute("text-anchor", textAnchor);
        tick.setAttribute("font-size", Graph.format(fontSize));
        tick.setAttribute("font-family", "monospace");
        tick.textContent = textContent;
        return tick;
    }

    static interpolate(previousPoints: number[], newPoints: number[], t: number): number[] {
        var count = Math.round(previousPoints.length + (newPoints.length - previousPoints.length) * t);
        count = Math.max(2, count);

        var result: number[] = [];
        for (var i = 0; i < count; i++) {
            var previousValue = i < previousPoints.length ? previousPoints[i] : newPoints[Math.min(i, newPoints.length - 1)];
            var newValue = i < newPoints.length ? newPoints[i] : previousPoints[Math.min(i, previousPoints.length - 1)];
            result.push(previousValue + (newValue - previousValue) * t);
        }

        return result;
    }

    static easeInOutCubic(t: number): number {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    static getCyFromPoint(points: number[], point: number, plotHeight: number): number {
        var bounds = Graph.range(points);
        var min = bounds.min;
        var max = bounds.max;
        if (max === min) return plotHeight / 2;
        var inset = Math.min(Graph.HoverRadius, plotHeight / 2);
        return plotHeight - inset - (point - min) / (max - min) * (plotHeight - 2 * inset);
    }

    static pointX(index: number, count: number, plotWidth: number): number {
        return -Graph.SideMargin + Graph.HoverRadius + (count > 1 ? index / (count - 1) * (plotWidth - 2 * Graph.HoverRadius) : 0);
    }

    static getPath(points: number[], plotWidth: number, plotHeight: number): { x: number, y: number }[] {
        var result: { x: number, y: number }[] = [];
        for (var i = 0; i < points.length; i++) {
            var x = Graph.pointX(i, points.length, plotWidth);
            result.push({ x: x, y: Graph.getCyFromPoint(points, points[i], plotHeight) });
        }
        return result;
    }

    static generateCleanPath(points: { x: number, y: number }[]): string {
        if (!points || points.length === 0) return "";
        if (points.length === 1) return `M ${Graph.format(points[0].x)} ${Graph.format(points[0].y)}`;
        if (points.length === 2) return `M ${Graph.format(points[0].x)} ${Graph.format(points[0].y)} L ${Graph.format(points[1].x)} ${Graph.format(points[1].y)}`;

        var n = points.length;
        var dx: number[] = new Array(n - 1);
        var dy: number[] = new Array(n - 1);
        var slope: number[] = new Array(n - 1);

        for (var i = 0; i < n - 1; i++) {
            dx[i] = points[i + 1].x - points[i].x;
            dy[i] = points[i + 1].y - points[i].y;
            slope[i] = Math.abs(dx[i]) < 1e-9 ? 0 : dy[i] / dx[i];
        }

        var tangents: number[] = new Array(n);
        for (var i = 1; i < n - 1; i++) {
            if (slope[i - 1] * slope[i] <= 0) {
                tangents[i] = 0;
            } else {
                var weight1 = dx[i];
                var weight2 = dx[i - 1];
                tangents[i] = (weight1 + weight2) / (weight1 / slope[i - 1] + weight2 / slope[i]);
            }
        }

        tangents[0] = slope[0];
        tangents[n - 1] = slope[n - 2];

        var result = `M ${Graph.format(points[0].x)} ${Graph.format(points[0].y)}`;
        for (var i = 0; i < n - 1; i++) {
            var p1 = points[i];
            var p2 = points[i + 1];

            var cpX1 = p1.x + dx[i] / 3.0;
            var cpY1 = p1.y + (dx[i] / 3.0) * tangents[i];
            var cpX2 = p2.x - dx[i] / 3.0;
            var cpY2 = p2.y - (dx[i] / 3.0) * tangents[i + 1];

            var minY = Math.min(p1.y, p2.y);
            var maxY = Math.max(p1.y, p2.y);

            if (Math.abs(slope[i]) < 1e-9) {
                cpY1 = p1.y;
                cpY2 = p2.y;
            } else {
                var isPeakOrValleyLeft = i > 0 && slope[i - 1] * slope[i] <= 0;
                var isPeakOrValleyRight = i < n - 2 && slope[i] * slope[i + 1] <= 0;

                if (isPeakOrValleyLeft || isPeakOrValleyRight) {
                    cpY1 = Math.min(Math.max(cpY1, minY), maxY);
                    cpY2 = Math.min(Math.max(cpY2, minY), maxY);
                }
            }

            result += ` C ${Graph.format(cpX1)} ${Graph.format(cpY1)}, ${Graph.format(cpX2)} ${Graph.format(cpY2)}, ${Graph.format(p2.x)} ${Graph.format(p2.y)}`;
        }

        return result;
    }

    static generateClosedPathForGradient(points: { x: number, y: number }[], chartBottomY: number): string {
        if (!points || points.length < 2) return "";
        var smoothCurve = Graph.generateCleanPath(points);
        if (!smoothCurve) return "";

        return smoothCurve +
            ` L ${Graph.format(points[points.length - 1].x)} ${Graph.format(chartBottomY)}` +
            ` L ${Graph.format(points[0].x)} ${Graph.format(chartBottomY)} Z`;
    }

    static format(value: number, decimals: number = 2): string {
        return String(Number(value.toFixed(Math.max(0, Math.floor(decimals)))));
    }
    static formatCompact(value: number): string {
        var abs = Math.abs(value);
        if (abs >= 1000) {
            return `${Number((value / 1000).toFixed(1))}k`;
        }
        return `${Number(value.toFixed(0))}`;
    }

    static formatFull(value: number, decimals: number = 2): string {
        var digits = Math.max(0, Math.floor(decimals));
        return `${value.toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
    }
}

ClassBringer.register(Graph);
