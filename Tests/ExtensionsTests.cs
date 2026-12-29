using System.ComponentModel.DataAnnotations;
using System.Globalization;
using Blazura.Extensions;
using Blazura;

namespace Tests;

public class StringExtensionTests
{
    [Fact]
    public void ToCapital_CapitalizesFirstLetter()
    {
        Assert.Equal("Hello", "hello".ToCapital());
        Assert.Equal("Hello", "Hello".ToCapital());
    }

    [Fact]
    public void ToCapital_EmptyOrWhitespace_ReturnsUnchanged()
    {
        Assert.Equal("", "".ToCapital());
        Assert.Equal("   ", "   ".ToCapital());
        string? nullString = null;
        Assert.Null(nullString.ToCapital());
    }

    [Fact]
    public void ToAllCapital_CapitalizesEachWord()
    {
        Assert.Equal("Hello World", "hello world".ToAllCapital());
    }

    [Fact]
    public void ToAllCapital_IgnoredWordsStayLowercase()
    {
        Assert.Equal("Hello and World", "hello and world".ToAllCapital(["and"]));
        Assert.Equal("Hello World", "hello world".ToAllCapital());
    }

    [Fact]
    public void Join_JoinsWithSeparator()
    {
        Assert.Equal("a,b,c", new[] { "a", "b", "c" }.Join(','));
        Assert.Equal("a-b", new[] { "a", "b" }.Join('-'));
        Assert.Equal("", Array.Empty<string>().Join(','));
    }
}

public class IntExtensionTests
{
    [Fact]
    public void ToSimple_SmallNumber_ReturnsPlain()
    {
        Assert.Equal("1000", 1000.ToSimple());
        Assert.Equal("42", 42.ToSimple());
        Assert.Equal("0", 0.ToSimple());
    }

    [Fact]
    public void ToSimple_Thousands_ReturnsK()
    {
        var separator = CultureInfo.CurrentCulture.NumberFormat.NumberDecimalSeparator;
        Assert.Equal($"18{separator}4k", 18420.ToSimple());
        Assert.Equal("2k", 2000.ToSimple());
    }

    [Fact]
    public void ToSimple_InvariantCulture_UsesDot()
    {
        Assert.Equal("18.4k", 18420.ToSimple(CultureInfo.InvariantCulture));
    }

    [Fact]
    public void ToSimple_Millions_ReturnsM()
    {
        Assert.Equal("1m", 1000000.ToSimple());
    }

    [Fact]
    public void ToSimple_Culture_CanBeChanged()
    {
        Assert.Equal("18,4k", 18420.ToSimple(new CultureInfo("de-DE")));
        Assert.Equal("18.4k", 18420.ToSimple(new CultureInfo("en-US")));
    }
}

public class TimeSpanExtensionTests
{
    [Fact]
    public void ToSimple_Days()
    {
        Assert.Equal("3 days ago", TimeSpan.FromDays(3).ToSimple());
    }

    [Fact]
    public void ToSimple_Hours()
    {
        Assert.Equal("5 hrs ago", TimeSpan.FromHours(5).ToSimple());
    }

    [Fact]
    public void ToSimple_Minutes()
    {
        Assert.Equal("42 min ago", TimeSpan.FromMinutes(42).ToSimple());
    }

    [Fact]
    public void ToSimple_Seconds()
    {
        Assert.Equal("9 sec ago", TimeSpan.FromSeconds(9).ToSimple());
    }
}

public class DateOnlyExtensionTests
{
    [Fact]
    public void ToSimple_Today()
    {
        Assert.Equal("today", DateOnly.FromDateTime(DateTime.UtcNow).ToSimple());
    }

    [Fact]
    public void ToSimple_PastDays()
    {
        Assert.Equal("3 days ago", DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-3)).ToSimple());
        Assert.Equal("1 day ago", DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)).ToSimple());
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
        Assert.Equal("Friendly name", DisplayNameHelper.GetDisplayName(() => new Sample().Property));
    }

    [Fact]
    public void GetDisplayName_AppliesFormat()
    {
        Assert.Equal("FRIENDLY NAME", DisplayNameHelper.GetDisplayName(() => new Sample().Property, s => s.ToUpper()));
    }
}
