// The last day to order a PRINTED collage and still have it arrive for Christmas, as it should read on the page
// ("December 15"). Leave it null until the shop has decided: the Christmas page then only says that a download is
// ready right away, and promises nothing about printing or delivery.
export const PRINT_ORDER_BY: string | null = 'December 15';

// The same day as a date (YYYY-MM-DD, the last day, in the visitor's own time), for the Christmas banner
// (src/components/seasonBanner). Keep the two in step. The banner shows from now until Christmas Day of that year, then
// Valentine's Day takes over (below). Each season hides itself, so next year every pair of lines needs a new date.
export const PRINT_ORDER_BY_DATE: string | null = '2026-12-15';

// The same for Valentine's Day (src/pages/Customer/gifts, the Valentine's page), as it should read on the page
// ("January 29"). Null until the shop has decided: the page then only says a download is ready right away.
export const VALENTINES_PRINT_ORDER_BY: string | null = "January 29";

// The same day as a date (YYYY-MM-DD), for the seasonal banner (src/components/seasonBanner): Valentine's Day takes over
// from the morning after Christmas Day (December 26 of the year before) and shows until February 14.
export const VALENTINES_PRINT_ORDER_BY_DATE: string | null = "2027-01-29";
