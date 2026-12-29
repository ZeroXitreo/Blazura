using System.Globalization;

namespace Blazura.Extensions;

public static class IntExtension
{
    public static string ToSimple(this int source, CultureInfo? culture = null)
    {
        var cultureInfo = culture ?? CultureInfo.CurrentCulture;
        return source switch
        {
            >= 1000000 => ((float)(source / 100000) / 10).ToString(cultureInfo) + "m",
            > 1000 => ((float)(source / 100) / 10).ToString(cultureInfo) + "k",
            _ => source.ToString(cultureInfo),
        };
    }
}
