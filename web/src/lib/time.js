export const TIME_ZONE = 'Europe/Istanbul';

const yearFormat = new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: TIME_ZONE });

// Years follow Türkiye time, like the dates on the page.
export const turkeyYear = (date) => Number(yearFormat.format(date));
