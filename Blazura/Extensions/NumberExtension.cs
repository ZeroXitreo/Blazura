using System.Globalization;
using System.Numerics;

namespace Blazura.Extensions;

public static class NumberExtension
{
    public static string ToCompact<T>(this T source, CultureInfo? culture = null) where T : INumber<T>
    {
        var dSource = double.CreateChecked(source);

        return double.Abs(dSource) switch
        {
            >= 1_000_000_000 => (dSource / 1_000_000_000).ToString("0.##", culture) + "b",
            >= 1_000_000 => (dSource / 1_000_000).ToString("0.##", culture) + "m",
            >= 1_000 => (dSource / 1_000).ToString("0.##", culture) + "k",
            _ => dSource.ToString("0.##", culture),
        };
    }
}
