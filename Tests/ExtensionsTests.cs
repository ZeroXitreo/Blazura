using AwesomeAssertions;
using Blazura;
using Blazura.Extensions;
using System.ComponentModel.DataAnnotations;
using System.Globalization;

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

public class NumberExtensionTests
{
    [Fact]
    public void ToCompact_SmallNumber_ReturnsPlain()
    {
        999.ToCompact().Should().Be("999");
        42.ToCompact().Should().Be("42");
        0.ToCompact().Should().Be("0");
    }

    [Fact]
    public void ToCompact_Thousands_ReturnsK()
    {
        var separator = CultureInfo.CurrentCulture.NumberFormat.NumberDecimalSeparator;
        1000.ToCompact().Should().Be("1k");
        18420.ToCompact().Should().Be($"18{separator}42k");
        2000.ToCompact().Should().Be("2k");
    }

    [Fact]
    public void ToCompact_InvariantCulture_UsesDot()
    {
        18420.ToCompact(CultureInfo.InvariantCulture).Should().Be("18.42k");
    }

    [Fact]
    public void ToCompact_Millions_ReturnsM()
    {
        1000000.ToCompact().Should().Be("1m");
    }

    [Fact]
    public void ToCompact_Culture_CanBeChanged()
    {
        18420.ToCompact(new CultureInfo("de-DE")).Should().Be("18,42k");
        18420.ToCompact(new CultureInfo("en-US")).Should().Be("18.42k");
    }

    [Fact]
    public void ToCompact_Long_UsesKAndM()
    {
        18420L.ToCompact(CultureInfo.InvariantCulture).Should().Be("18.42k");
        1000000L.ToCompact(CultureInfo.InvariantCulture).Should().Be("1m");
        (-2000L).ToCompact(CultureInfo.InvariantCulture).Should().Be("-2k");
    }

    [Fact]
    public void ToCompact_Double_UsesKAndM()
    {
        18420.5.ToCompact(CultureInfo.InvariantCulture).Should().Be("18.42k");
        2000.0.ToCompact(CultureInfo.InvariantCulture).Should().Be("2k");
        1000.0.ToCompact(CultureInfo.InvariantCulture).Should().Be("1k");
        42.25.ToCompact(CultureInfo.InvariantCulture).Should().Be("42.25");
        2500000.0.ToCompact(CultureInfo.InvariantCulture).Should().Be("2.5m");
        (-1500000.0).ToCompact(CultureInfo.InvariantCulture).Should().Be("-1.5m");
    }

    [Fact]
    public void ToCompact_Float_UsesKAndM()
    {
        18420.5f.ToCompact(CultureInfo.InvariantCulture).Should().Be("18.42k");
        42.25f.ToCompact(CultureInfo.InvariantCulture).Should().Be("42.25");
    }

    [Fact]
    public void ToCompact_Decimal_UsesKAndM()
    {
        18420.5m.ToCompact(CultureInfo.InvariantCulture).Should().Be("18.42k");
        42.25m.ToCompact(CultureInfo.InvariantCulture).Should().Be("42.25");
        1000000m.ToCompact(CultureInfo.InvariantCulture).Should().Be("1m");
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
