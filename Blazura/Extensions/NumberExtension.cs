using System.Globalization;
using System.Numerics;

namespace Blazura.Extensions;

public static class NumberExtension
{
    public static string ToCompact<T>(this T source, CultureInfo? culture = null) where T : INumber<T>
    {
        var cultureInfo = culture ?? CultureInfo.CurrentCulture;
        var dSource = double.CreateChecked(source);

        return double.Abs(dSource) switch
        {
            >= 1_000_000_000 => (dSource / 1_000_000_000).ToString("0.##", cultureInfo) + "b",
            >= 1_000_000 => (dSource / 1_000_000).ToString("0.##", cultureInfo) + "m",
            >= 1_000 => (dSource / 1_000).ToString("0.##", cultureInfo) + "k",
            _ => dSource.ToString("0.##", cultureInfo),
        };
    }
}
