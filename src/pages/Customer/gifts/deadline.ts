// The last day to order a PRINTED collage and still have it arrive for Christmas, as it should read on the page
// ("December 15"). Leave it null until the shop has decided: the Christmas page then only says that a download is
// ready right away, and promises nothing about printing or delivery.
export const PRINT_ORDER_BY: string | null = 'December 15';

// The same day as a date (YYYY-MM-DD, the last day, in the visitor's own time), for the Christmas banner
// (src/components/christmasBanner). Keep the two in step. The banner shows from now until Christmas Day of that year and
// then disappears by itself, so next season both lines need a new date.
export const PRINT_ORDER_BY_DATE: string | null = '2026-12-15';
