using Blazura.Components;
using Blazura.Models;

namespace Tests;

public class BadgeTests : BunitContext
{
    [Fact]
    public void Renders_Text_With_Defaults()
    {
        var cut = Render<Badge>(parameters => parameters
            .Add(p => p.Text, "3")
            .AddChildContent("<span>content</span>")
        );

        var badge = cut.Find(".Badge");
        Assert.Contains("Badge", badge.ClassList);
        Assert.Contains("TopRight", badge.ClassList);
        Assert.Contains("Error", badge.ClassList);
        Assert.Equal("3", badge.TextContent);
        Assert.Equal("content", cut.Find("span").TextContent);
    }

    [Fact]
    public void Renders_Hidden_Badge()
    {
        var cut = Render<Badge>(parameters => parameters
            .Add(p => p.Text, "9")
            .Add(p => p.HideBadge, true)
            .Add(p => p.BadgeAnchor, BadgeAnchor.BottomLeft)
            .Add(p => p.Color, Color.Success)
            .AddChildContent("<span>content</span>")
        );

        var badge = cut.Find(".Badge");
        Assert.Contains("Badge", badge.ClassList);
        Assert.Contains("hidden", badge.ClassList);
        Assert.Contains("BottomLeft", badge.ClassList);
        Assert.Contains("Success", badge.ClassList);
        Assert.Equal("9", badge.TextContent);
    }

    [Fact]
    public void Renders_No_ChildContent()
    {
        var cut = Render<Badge>(parameters => parameters
            .Add(p => p.Text, "1")
        );

        var badge = cut.Find(".Badge");
        Assert.Contains("Badge", badge.ClassList);
        Assert.Contains("TopRight", badge.ClassList);
        Assert.Contains("Error", badge.ClassList);
        Assert.Equal("1", badge.TextContent);
        Assert.Empty(cut.FindAll("span"));
    }
}
