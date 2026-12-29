using System.ComponentModel.DataAnnotations;
using System.Globalization;
using AwesomeAssertions;
using Blazura.Extensions;
using Blazura;

namespace Tests;

public class StringExtensionTests
{
    [Fact]
    public void ToCapital_CapitalizesFirstLetter()
    {
        "hello".ToCapital().Should().Be("Hello");
        "Hello".ToCapital().Should().Be("Hello");
    }

    [Fact]
    public void ToCapital_EmptyOrWhitespace_ReturnsUnchanged()
    {
        "".ToCapital().Should().Be("");
        "   ".ToCapital().Should().Be("   ");
        string? nullString = null;
        nullString!.ToCapital().Should().BeNull();
    }

    [Fact]
    public void ToAllCapital_CapitalizesEachWord()
    {
        "hello world".ToAllCapital().Should().Be("Hello World");
    }

    [Fact]
    public void ToAllCapital_IgnoredWordsStayLowercase()
    {
        "hello and world".ToAllCapital(["and"]).Should().Be("Hello and World");
        "hello world".ToAllCapital().Should().Be("Hello World");
    }

    [Fact]
    public void Join_JoinsWithSeparator()
    {
        new[] { "a", "b", "c" }.Join(',').Should().Be("a,b,c");
        new[] { "a", "b" }.Join('-').Should().Be("a-b");
        Array.Empty<string>().Join(',').Should().Be("");
    }
}

public class IntExtensionTests
{
    [Fact]
    public void ToSimple_SmallNumber_ReturnsPlain()
    {
        1000.ToSimple().Should().Be("1000");
        42.ToSimple().Should().Be("42");
        0.ToSimple().Should().Be("0");
    }

    [Fact]
    public void ToSimple_Thousands_ReturnsK()
    {
        var separator = CultureInfo.CurrentCulture.NumberFormat.NumberDecimalSeparator;
        18420.ToSimple().Should().Be($"18{separator}4k");
        2000.ToSimple().Should().Be("2k");
    }

    [Fact]
    public void ToSimple_InvariantCulture_UsesDot()
    {
        18420.ToSimple(CultureInfo.InvariantCulture).Should().Be("18.4k");
    }

    [Fact]
    public void ToSimple_Millions_ReturnsM()
    {
        1000000.ToSimple().Should().Be("1m");
    }

    [Fact]
    public void ToSimple_Culture_CanBeChanged()
    {
        18420.ToSimple(new CultureInfo("de-DE")).Should().Be("18,4k");
        18420.ToSimple(new CultureInfo("en-US")).Should().Be("18.4k");
    }
}

public class TimeSpanExtensionTests
{
    [Fact]
    public void ToSimple_Days()
    {
        TimeSpan.FromDays(3).ToSimple().Should().Be("3 days ago");
    }

    [Fact]
    public void ToSimple_Hours()
    {
        TimeSpan.FromHours(5).ToSimple().Should().Be("5 hrs ago");
    }

    [Fact]
    public void ToSimple_Minutes()
    {
        TimeSpan.FromMinutes(42).ToSimple().Should().Be("42 min ago");
    }

    [Fact]
    public void ToSimple_Seconds()
    {
        TimeSpan.FromSeconds(9).ToSimple().Should().Be("9 sec ago");
    }
}

public class DateOnlyExtensionTests
{
    [Fact]
    public void ToSimple_Today()
    {
        DateOnly.FromDateTime(DateTime.UtcNow).ToSimple().Should().Be("today");
    }

    [Fact]
    public void ToSimple_PastDays()
    {
        DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-3)).ToSimple().Should().Be("3 days ago");
        DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)).ToSimple().Should().Be("1 day ago");
    }
}

public class DisplayNameHelperTests
{
    public class Sample
    {
        [Display(Name = "Friendly name")]
        public string Property { get; set; } = "";
    }

    [Fact]
    public void GetDisplayName_UsesDisplayAttribute()
    {
        DisplayNameHelper.GetDisplayName(() => new Sample().Property).Should().Be("Friendly name");
    }

    [Fact]
    public void GetDisplayName_AppliesFormat()
    {
        DisplayNameHelper.GetDisplayName(() => new Sample().Property, s => s.ToUpper()).Should().Be("FRIENDLY NAME");
    }
}
