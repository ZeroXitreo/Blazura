using AwesomeAssertions;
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
        badge.ClassList.Should().Contain("Badge");
        badge.ClassList.Should().Contain("TopRight");
        badge.ClassList.Should().Contain("Error");
        badge.TextContent.Should().Be("3");
        cut.Find("span").TextContent.Should().Be("content");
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
        badge.ClassList.Should().Contain("Badge");
        badge.ClassList.Should().Contain("hidden");
        badge.ClassList.Should().Contain("BottomLeft");
        badge.ClassList.Should().Contain("Success");
        badge.TextContent.Should().Be("9");
    }

    [Fact]
    public void Renders_No_ChildContent()
    {
        var cut = Render<Badge>(parameters => parameters
            .Add(p => p.Text, "1")
        );

        var badge = cut.Find(".Badge");
        badge.ClassList.Should().Contain("Badge");
        badge.ClassList.Should().Contain("TopRight");
        badge.ClassList.Should().Contain("Error");
        badge.TextContent.Should().Be("1");
        cut.FindAll("span").Should().BeEmpty();
    }
}
