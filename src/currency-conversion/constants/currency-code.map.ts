/**
 * Currency code mapping from Monobank numeric codes to ISO 4217 codes
 */
export const CURRENCY_CODE_MAP: Record<number, string> = {
  // Major currencies
  840: 'USD', // US Dollar
  978: 'EUR', // Euro
  980: 'UAH', // Ukrainian Hryvnia
  826: 'GBP', // British Pound
  756: 'CHF', // Swiss Franc
  985: 'PLN', // Polish Zloty
  124: 'CAD', // Canadian Dollar
  156: 'CNY', // Chinese Yuan
  392: 'JPY', // Japanese Yen
  36: 'AUD', // Australian Dollar
  554: 'NZD', // New Zealand Dollar
  752: 'SEK', // Swedish Krona
  578: 'NOK', // Norwegian Krone
  208: 'DKK', // Danish Krone
  203: 'CZK', // Czech Koruna
  348: 'HUF', // Hungarian Forint
  946: 'RON', // Romanian Leu
  975: 'BGN', // Bulgarian Lev
  191: 'HRK', // Croatian Kuna
  356: 'INR', // Indian Rupee
  410: 'KRW', // South Korean Won
  702: 'SGD', // Singapore Dollar
  344: 'HKD', // Hong Kong Dollar
  398: 'KZT', // Kazakhstani Tenge
  51: 'AMD', // Armenian Dram
  417: 'KGS', // Kyrgyzstani Som
  498: 'MDL', // Moldovan Leu
  949: 'TRY', // Turkish Lira
  944: 'AZN', // Azerbaijani Manat
  933: 'BYN', // Belarusian Ruble
  // Additional currencies from API response
  784: 'AED', // United Arab Emirates Dirham
  971: 'AFN', // Afghan Afghani
  8: 'ALL', // Albanian Lek
  973: 'AOA', // Angolan Kwanza
  32: 'ARS', // Argentine Peso
  50: 'BDT', // Bangladesh Taka
  48: 'BHD', // Bahraini Dinar
  108: 'BIF', // Burundian Franc
  96: 'BND', // Brunei Dollar
  68: 'BOB', // Bolivian Boliviano
  986: 'BRL', // Brazilian Real
  72: 'BWP', // Botswana Pula
  152: 'CLP', // Chilean Peso
  170: 'COP', // Colombian Peso
  188: 'CRC', // Costa Rican Colón
  192: 'CUP', // Cuban Peso
  262: 'DJF', // Djiboutian Franc
  12: 'DZD', // Algerian Dinar
  818: 'EGP', // Egyptian Pound
  230: 'ETB', // Ethiopian Birr
  981: 'GEL', // Georgian Lari
  936: 'GHS', // Ghanaian Cedi
  270: 'GMD', // Gambian Dalasi
  324: 'GNF', // Guinean Franc
  376: 'ILS', // Israeli Shekel
  368: 'IQD', // Iraqi Dinar
  352: 'ISK', // Icelandic Krona
  400: 'JOD', // Jordanian Dinar
  404: 'KES', // Kenyan Shilling
  116: 'KHR', // Cambodian Riel
  414: 'KWD', // Kuwaiti Dinar
  418: 'LAK', // Lao Kip
  422: 'LBP', // Lebanese Pound
  144: 'LKR', // Sri Lankan Rupee
  434: 'LYD', // Libyan Dinar
  504: 'MAD', // Moroccan Dirham
  969: 'MGA', // Malagasy Ariary
  807: 'MKD', // Macedonian Denar
  496: 'MNT', // Mongolian Tugrik
  480: 'MUR', // Mauritian Rupee
  454: 'MWK', // Malawian Kwacha
  484: 'MXN', // Mexican Peso
  458: 'MYR', // Malaysian Ringgit
  943: 'MZN', // Mozambican Metical
  516: 'NAD', // Namibian Dollar
  566: 'NGN', // Nigerian Naira
  558: 'NIO', // Nicaraguan Córdoba
  524: 'NPR', // Nepalese Rupee
  512: 'OMR', // Omani Rial
  604: 'PEN', // Peruvian Sol
  608: 'PHP', // Philippine Peso
  586: 'PKR', // Pakistani Rupee
  600: 'PYG', // Paraguayan Guaraní
  634: 'QAR', // Qatari Riyal
  941: 'RSD', // Serbian Dinar
  682: 'SAR', // Saudi Riyal
  690: 'SCR', // Seychellois Rupee
  938: 'SDG', // Sudanese Pound
  694: 'SLL', // Sierra Leonean Leone
  706: 'SOS', // Somali Shilling
  968: 'SRD', // Surinamese Dollar
  748: 'SZL', // Swazi Lilangeni
  764: 'THB', // Thai Baht
  972: 'TJS', // Tajikistani Somoni
  788: 'TND', // Tunisian Dinar
  901: 'TWD', // New Taiwan Dollar
  834: 'TZS', // Tanzanian Shilling
  800: 'UGX', // Ugandan Shilling
  858: 'UYU', // Uruguayan Peso
  860: 'UZS', // Uzbekistani Som
  704: 'VND', // Vietnamese Dong
  950: 'XAF', // Central African CFA Franc
  952: 'XOF', // West African CFA Franc
  886: 'YER', // Yemeni Rial
  710: 'ZAR', // South African Rand
};

