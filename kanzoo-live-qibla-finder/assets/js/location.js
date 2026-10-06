/**
 * Live Qibla Finder - location module.
 *
 * GPS (browser Geolocation API) first; manual fallback via a built-in city list,
 * typed coordinates, and optionally OpenStreetMap Nominatim (disabled by default).
 * Coordinates stay in the browser: nothing here sends them to this website or stores them.
 */
(function (root) {
	'use strict';

	var KZQF = root.KZQF = root.KZQF || {};

	/* ------------------------------------------------------------------ */
	/* GPS                                                                 */
	/* ------------------------------------------------------------------ */

	/**
	 * Get the current position. Tries high accuracy first, then retries once
	 * with network/low accuracy if the first attempt times out or is unavailable.
	 *
	 * Resolves {lat, lng, accuracy}; rejects {code: 'denied'|'unavailable'|'timeout'|'insecure'|'unsupported'}.
	 */
	function getPosition() {
		return new Promise(function (resolve, reject) {
			if (root.isSecureContext === false) {
				reject({ code: 'insecure' });
				return;
			}
			if (!root.navigator || !root.navigator.geolocation) {
				reject({ code: 'unsupported' });
				return;
			}

			var attempts = [
				{ enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
				{ enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
			];

			function attempt(index) {
				root.navigator.geolocation.getCurrentPosition(function (pos) {
					var c = pos.coords;
					if (!isValid(c.latitude, c.longitude)) {
						reject({ code: 'unavailable' });
						return;
					}
					resolve({ lat: c.latitude, lng: c.longitude, accuracy: c.accuracy || null });
				}, function (err) {
					var code = err && err.code === 1 ? 'denied' : (err && err.code === 3 ? 'timeout' : 'unavailable');
					if (code !== 'denied' && index + 1 < attempts.length) {
						attempt(index + 1);
						return;
					}
					reject({ code: code });
				}, attempts[index]);
			}

			attempt(0);
		});
	}

	function isValid(lat, lng) {
		return typeof lat === 'number' && typeof lng === 'number' && isFinite(lat) && isFinite(lng) &&
			lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
	}

	/* ------------------------------------------------------------------ */
	/* Built-in city list: [label, latitude, longitude]                   */
	/* Ordered so that larger cities win when names are ambiguous.        */
	/* ------------------------------------------------------------------ */

	var CITIES = [
		['New York, NY, USA', 40.7128, -74.0060], ['Los Angeles, CA, USA', 34.0522, -118.2437], ['Chicago, IL, USA', 41.8781, -87.6298],
		['Houston, TX, USA', 29.7604, -95.3698], ['Phoenix, AZ, USA', 33.4484, -112.0740], ['Philadelphia, PA, USA', 39.9526, -75.1652],
		['San Antonio, TX, USA', 29.4241, -98.4936], ['San Diego, CA, USA', 32.7157, -117.1611], ['Dallas, TX, USA', 32.7767, -96.7970],
		['San Jose, CA, USA', 37.3382, -121.8863], ['Austin, TX, USA', 30.2672, -97.7431], ['Jacksonville, FL, USA', 30.3322, -81.6557],
		['Fort Worth, TX, USA', 32.7555, -97.3308], ['Columbus, OH, USA', 39.9612, -82.9988], ['Charlotte, NC, USA', 35.2271, -80.8431],
		['Indianapolis, IN, USA', 39.7684, -86.1581], ['San Francisco, CA, USA', 37.7749, -122.4194], ['Seattle, WA, USA', 47.6062, -122.3321],
		['Denver, CO, USA', 39.7392, -104.9903], ['Washington, DC, USA', 38.9072, -77.0369], ['Nashville, TN, USA', 36.1627, -86.7816],
		['Oklahoma City, OK, USA', 35.4676, -97.5164], ['El Paso, TX, USA', 31.7619, -106.4850], ['Boston, MA, USA', 42.3601, -71.0589],
		['Portland, OR, USA', 45.5152, -122.6784], ['Las Vegas, NV, USA', 36.1699, -115.1398], ['Detroit, MI, USA', 42.3314, -83.0458],
		['Memphis, TN, USA', 35.1495, -90.0490], ['Louisville, KY, USA', 38.2527, -85.7585], ['Baltimore, MD, USA', 39.2904, -76.6122],
		['Milwaukee, WI, USA', 43.0389, -87.9065], ['Albuquerque, NM, USA', 35.0844, -106.6504], ['Tucson, AZ, USA', 32.2226, -110.9747],
		['Fresno, CA, USA', 36.7378, -119.7871], ['Sacramento, CA, USA', 38.5816, -121.4944], ['Kansas City, MO, USA', 39.0997, -94.5786],
		['Mesa, AZ, USA', 33.4152, -111.8315], ['Atlanta, GA, USA', 33.7490, -84.3880], ['Omaha, NE, USA', 41.2565, -95.9345],
		['Colorado Springs, CO, USA', 38.8339, -104.8214], ['Raleigh, NC, USA', 35.7796, -78.6382], ['Long Beach, CA, USA', 33.7701, -118.1937],
		['Virginia Beach, VA, USA', 36.8529, -75.9780], ['Miami, FL, USA', 25.7617, -80.1918], ['Oakland, CA, USA', 37.8044, -122.2712],
		['Minneapolis, MN, USA', 44.9778, -93.2650], ['Tulsa, OK, USA', 36.1540, -95.9928], ['Bakersfield, CA, USA', 35.3733, -119.0187],
		['Wichita, KS, USA', 37.6872, -97.3301], ['Arlington, TX, USA', 32.7357, -97.1081], ['Aurora, CO, USA', 39.7294, -104.8319],
		['Tampa, FL, USA', 27.9506, -82.4572], ['New Orleans, LA, USA', 29.9511, -90.0715], ['Cleveland, OH, USA', 41.4993, -81.6944],
		['Honolulu, HI, USA', 21.3069, -157.8583], ['Anaheim, CA, USA', 33.8366, -117.9143], ['Orlando, FL, USA', 28.5383, -81.3792],
		['Irvine, CA, USA', 33.6846, -117.8265], ['Riverside, CA, USA', 33.9533, -117.3962], ['Lexington, KY, USA', 38.0406, -84.5037],
		['Stockton, CA, USA', 37.9577, -121.2908], ['Corpus Christi, TX, USA', 27.8006, -97.3964], ['Pittsburgh, PA, USA', 40.4406, -79.9959],
		['St. Louis, MO, USA', 38.6270, -90.1994], ['Cincinnati, OH, USA', 39.1031, -84.5120], ['Anchorage, AK, USA', 61.2181, -149.9003],
		['Henderson, NV, USA', 36.0395, -114.9817], ['Greensboro, NC, USA', 36.0726, -79.7920], ['Plano, TX, USA', 33.0198, -96.6989],
		['Newark, NJ, USA', 40.7357, -74.1724], ['Toledo, OH, USA', 41.6528, -83.5379], ['Lincoln, NE, USA', 40.8136, -96.7026],
		['Jersey City, NJ, USA', 40.7178, -74.0431], ['Chandler, AZ, USA', 33.3062, -111.8413], ['Fort Wayne, IN, USA', 41.0793, -85.1394],
		['Buffalo, NY, USA', 42.8864, -78.8784], ['Durham, NC, USA', 35.9940, -78.8986], ['St. Petersburg, FL, USA', 27.7676, -82.6403],
		['Laredo, TX, USA', 27.5306, -99.4803], ['Lubbock, TX, USA', 33.5779, -101.8552], ['Madison, WI, USA', 43.0731, -89.4012],
		['Gilbert, AZ, USA', 33.3528, -111.7890], ['Reno, NV, USA', 39.5296, -119.8138], ['Glendale, AZ, USA', 33.5387, -112.1860],
		['Boise, ID, USA', 43.6150, -116.2023], ['Richmond, VA, USA', 37.5407, -77.4360], ['Spokane, WA, USA', 47.6588, -117.4260],
		['Des Moines, IA, USA', 41.5868, -93.6250], ['Birmingham, UK', 52.4862, -1.8904], ['Rochester, NY, USA', 43.1566, -77.6088],
		['Salt Lake City, UT, USA', 40.7608, -111.8910], ['Baton Rouge, LA, USA', 30.4515, -91.1871], ['Grand Rapids, MI, USA', 42.9634, -85.6681],
		['Little Rock, AR, USA', 34.7465, -92.2896], ['Knoxville, TN, USA', 35.9606, -83.9207], ['Providence, RI, USA', 41.8240, -71.4128],
		['Hartford, CT, USA', 41.7658, -72.6734], ['Jackson, MS, USA', 32.2988, -90.1848], ['Columbia, SC, USA', 34.0007, -81.0348],
		['Charleston, SC, USA', 32.7765, -79.9311], ['Savannah, GA, USA', 32.0809, -81.0912], ['Dearborn, MI, USA', 42.3223, -83.1763],
		['Paterson, NJ, USA', 40.9168, -74.1718], ['Albany, NY, USA', 42.6526, -73.7562], ['Syracuse, NY, USA', 43.0481, -76.1474],
		['Allentown, PA, USA', 40.6023, -75.4714], ['Harrisburg, PA, USA', 40.2732, -76.8867], ['Worcester, MA, USA', 42.2626, -71.8023],
		['Springfield, MO, USA', 37.2090, -93.2923], ['Portland, ME, USA', 43.6591, -70.2568], ['Burlington, VT, USA', 44.4759, -73.2121],
		['Manchester, UK', 53.4808, -2.2426], ['Wilmington, NC, USA', 34.2104, -77.8868], ['Norfolk, VA, USA', 36.8508, -76.2859],
		['Alexandria, Egypt', 31.2001, 29.9187], ['Silver Spring, MD, USA', 38.9907, -77.0261], ['Akron, OH, USA', 41.0814, -81.5190],
		['Dayton, OH, USA', 39.7589, -84.1916], ['Ann Arbor, MI, USA', 42.2808, -83.7430], ['Lansing, MI, USA', 42.7325, -84.5555],
		['Green Bay, WI, USA', 44.5133, -88.0133], ['St. Paul, MN, USA', 44.9537, -93.0900], ['Rochester, MN, USA', 44.0121, -92.4802],
		['Fargo, ND, USA', 46.8772, -96.7898], ['Sioux Falls, SD, USA', 43.5446, -96.7311], ['Bismarck, ND, USA', 46.8083, -100.7837],
		['Billings, MT, USA', 45.7833, -108.5007], ['Cheyenne, WY, USA', 41.1400, -104.8202], ['Santa Fe, NM, USA', 35.6870, -105.9378],
		['Springfield, IL, USA', 39.7817, -89.6501], ['Peoria, IL, USA', 40.6936, -89.5890], ['Naperville, IL, USA', 41.7508, -88.1535],
		['Bridgeview, IL, USA', 41.7500, -87.8042], ['Evansville, IN, USA', 37.9716, -87.5711], ['Chattanooga, TN, USA', 35.0456, -85.3097],
		['Huntsville, AL, USA', 34.7304, -86.5861], ['Mobile, AL, USA', 30.6954, -88.0399], ['Montgomery, AL, USA', 32.3792, -86.3077],
		['Tallahassee, FL, USA', 30.4383, -84.2807], ['Fort Lauderdale, FL, USA', 26.1224, -80.1373], ['West Palm Beach, FL, USA', 26.7153, -80.0534],
		['Gainesville, FL, USA', 29.6516, -82.3248], ['Pensacola, FL, USA', 30.4213, -87.2169], ['Shreveport, LA, USA', 32.5252, -93.7502],
		['Lafayette, LA, USA', 30.2241, -92.0198], ['Amarillo, TX, USA', 35.2220, -101.8313], ['Waco, TX, USA', 31.5493, -97.1467],
		['Irving, TX, USA', 32.8140, -96.9489], ['Garland, TX, USA', 32.9126, -96.6389], ['Sugar Land, TX, USA', 29.6197, -95.6349],
		['McAllen, TX, USA', 26.2034, -98.2300], ['Brownsville, TX, USA', 25.9017, -97.4975], ['Tempe, AZ, USA', 33.4255, -111.9400],
		['Flagstaff, AZ, USA', 35.1983, -111.6513], ['Provo, UT, USA', 40.2338, -111.6585], ['Eugene, OR, USA', 44.0521, -123.0868],
		['Salem, OR, USA', 44.9429, -123.0351], ['Tacoma, WA, USA', 47.2529, -122.4443], ['Bellevue, WA, USA', 47.6101, -122.2015],
		['Olympia, WA, USA', 47.0379, -122.9007], ['Juneau, AK, USA', 58.3019, -134.4197], ['Fairbanks, AK, USA', 64.8378, -147.7164],
		['Hilo, HI, USA', 19.7241, -155.0868], ['Santa Ana, CA, USA', 33.7455, -117.8677], ['Fremont, CA, USA', 37.5485, -121.9886],
		['Santa Clara, CA, USA', 37.3541, -121.9552], ['San Bernardino, CA, USA', 34.1083, -117.2898], ['Modesto, CA, USA', 37.6391, -120.9969],
		['Santa Barbara, CA, USA', 34.4208, -119.6982], ['Topeka, KS, USA', 39.0473, -95.6752], ['Overland Park, KS, USA', 38.9822, -94.6708],
		['Springfield, MA, USA', 42.1015, -72.5898], ['Columbia, MO, USA', 38.9517, -92.3341], ['Iowa City, IA, USA', 41.6611, -91.5302],
		['Cedar Rapids, IA, USA', 41.9779, -91.6656], ['Charleston, WV, USA', 38.3498, -81.6326], ['Morgantown, WV, USA', 39.6295, -79.9559],
		['Trenton, NJ, USA', 40.2206, -74.7597], ['New Haven, CT, USA', 41.3083, -72.9279], ['Stamford, CT, USA', 41.0534, -73.5387],
		['Yonkers, NY, USA', 40.9312, -73.8988], ['Brooklyn, NY, USA', 40.6782, -73.9442], ['Bronx, NY, USA', 40.8448, -73.8648],
		['Queens, NY, USA', 40.7282, -73.7949], ['Annapolis, MD, USA', 38.9784, -76.4922], ['Augusta, GA, USA', 33.4735, -82.0105],
		['Macon, GA, USA', 32.8407, -83.6324], ['Asheville, NC, USA', 35.5951, -82.5515], ['Greenville, SC, USA', 34.8526, -82.3940],
		['Wilmington, DE, USA', 39.7391, -75.5398], ['Dover, DE, USA', 39.1582, -75.5244], ['Concord, NH, USA', 43.2081, -71.5376],
		['Carson City, NV, USA', 39.1638, -119.7674], ['Helena, MT, USA', 46.5891, -112.0391], ['San Juan, Puerto Rico', 18.4655, -66.1057],
		['Toronto, ON, Canada', 43.6532, -79.3832], ['Montreal, QC, Canada', 45.5019, -73.5674], ['Vancouver, BC, Canada', 49.2827, -123.1207],
		['Calgary, AB, Canada', 51.0447, -114.0719], ['Edmonton, AB, Canada', 53.5461, -113.4938], ['Ottawa, ON, Canada', 45.4215, -75.6972],
		['Winnipeg, MB, Canada', 49.8951, -97.1384], ['Mississauga, ON, Canada', 43.5890, -79.6441], ['Quebec City, QC, Canada', 46.8139, -71.2080],
		['Halifax, NS, Canada', 44.6488, -63.5752], ['Hamilton, ON, Canada', 43.2557, -79.8711], ['Windsor, ON, Canada', 42.3149, -83.0364],
		['Saskatoon, SK, Canada', 52.1332, -106.6700], ['Regina, SK, Canada', 50.4452, -104.6189], ['Mexico City, Mexico', 19.4326, -99.1332],
		['Guadalajara, Mexico', 20.6597, -103.3496], ['Monterrey, Mexico', 25.6866, -100.3161], ['Tijuana, Mexico', 32.5149, -117.0382],
		['London, UK', 51.5074, -0.1278], ['London, ON, Canada', 42.9849, -81.2453], ['Birmingham, AL, USA', 33.5186, -86.8104],
		['Manchester, NH, USA', 42.9956, -71.4548], ['Glasgow, UK', 55.8642, -4.2518], ['Dublin, Ireland', 53.3498, -6.2603],
		['Paris, France', 48.8566, 2.3522], ['Berlin, Germany', 52.5200, 13.4050], ['Madrid, Spain', 40.4168, -3.7038],
		['Rome, Italy', 41.9028, 12.4964], ['Amsterdam, Netherlands', 52.3676, 4.9041], ['Brussels, Belgium', 50.8503, 4.3517],
		['Vienna, Austria', 48.2082, 16.3738], ['Zurich, Switzerland', 47.3769, 8.5417], ['Stockholm, Sweden', 59.3293, 18.0686],
		['Oslo, Norway', 59.9139, 10.7522], ['Copenhagen, Denmark', 55.6761, 12.5683], ['Helsinki, Finland', 60.1699, 24.9384],
		['Lisbon, Portugal', 38.7223, -9.1393], ['Athens, Greece', 37.9838, 23.7275], ['Warsaw, Poland', 52.2297, 21.0122],
		['Kyiv, Ukraine', 50.4501, 30.5234], ['Moscow, Russia', 55.7558, 37.6173], ['Sarajevo, Bosnia and Herzegovina', 43.8563, 18.4131],
		['Istanbul, Turkey', 41.0082, 28.9784], ['Ankara, Turkey', 39.9334, 32.8597], ['Makkah, Saudi Arabia', 21.3891, 39.8579],
		['Madinah, Saudi Arabia', 24.5247, 39.5692], ['Riyadh, Saudi Arabia', 24.7136, 46.6753], ['Jeddah, Saudi Arabia', 21.4858, 39.1925],
		['Dubai, UAE', 25.2048, 55.2708], ['Abu Dhabi, UAE', 24.4539, 54.3773], ['Doha, Qatar', 25.2854, 51.5310],
		['Kuwait City, Kuwait', 29.3759, 47.9774], ['Manama, Bahrain', 26.2285, 50.5860], ['Muscat, Oman', 23.5880, 58.3829],
		['Amman, Jordan', 31.9454, 35.9284], ['Jerusalem', 31.7683, 35.2137], ['Beirut, Lebanon', 33.8938, 35.5018],
		['Damascus, Syria', 33.5138, 36.2765], ['Baghdad, Iraq', 33.3152, 44.3661], ['Tehran, Iran', 35.6892, 51.3890],
		['Cairo, Egypt', 30.0444, 31.2357], ['Alexandria, VA, USA', 38.8048, -77.0469], ['Khartoum, Sudan', 15.5007, 32.5599],
		['Casablanca, Morocco', 33.5731, -7.5898], ['Rabat, Morocco', 34.0209, -6.8416], ['Algiers, Algeria', 36.7538, 3.0588],
		['Tunis, Tunisia', 36.8065, 10.1815], ['Tripoli, Libya', 32.8872, 13.1913], ['Lagos, Nigeria', 6.5244, 3.3792],
		['Abuja, Nigeria', 9.0765, 7.3986], ['Kano, Nigeria', 12.0022, 8.5920], ['Accra, Ghana', 5.6037, -0.1870],
		['Dakar, Senegal', 14.7167, -17.4677], ['Nairobi, Kenya', -1.2921, 36.8219], ['Mombasa, Kenya', -4.0435, 39.6682],
		['Addis Ababa, Ethiopia', 8.9806, 38.7578], ['Mogadishu, Somalia', 2.0469, 45.3182], ['Dar es Salaam, Tanzania', -6.7924, 39.2083],
		['Johannesburg, South Africa', -26.2041, 28.0473], ['Cape Town, South Africa', -33.9249, 18.4241], ['Durban, South Africa', -29.8587, 31.0218],
		['Karachi, Pakistan', 24.8607, 67.0011], ['Lahore, Pakistan', 31.5204, 74.3587], ['Islamabad, Pakistan', 33.6844, 73.0479],
		['Peshawar, Pakistan', 34.0151, 71.5249], ['Delhi, India', 28.6139, 77.2090], ['Mumbai, India', 19.0760, 72.8777],
		['Hyderabad, India', 17.3850, 78.4867], ['Bengaluru, India', 12.9716, 77.5946], ['Chennai, India', 13.0827, 80.2707],
		['Kolkata, India', 22.5726, 88.3639], ['Dhaka, Bangladesh', 23.8103, 90.4125], ['Kabul, Afghanistan', 34.5553, 69.2075],
		['Tashkent, Uzbekistan', 41.2995, 69.2401], ['Almaty, Kazakhstan', 43.2220, 76.8512], ['Baku, Azerbaijan', 40.4093, 49.8671],
		['Colombo, Sri Lanka', 6.9271, 79.8612], ['Kathmandu, Nepal', 27.7172, 85.3240], ['Kuala Lumpur, Malaysia', 3.1390, 101.6869],
		['Singapore', 1.3521, 103.8198], ['Jakarta, Indonesia', -6.2088, 106.8456], ['Surabaya, Indonesia', -7.2575, 112.7521],
		['Bangkok, Thailand', 13.7563, 100.5018], ['Manila, Philippines', 14.5995, 120.9842], ['Beijing, China', 39.9042, 116.4074],
		['Shanghai, China', 31.2304, 121.4737], ['Hong Kong', 22.3193, 114.1694], ['Tokyo, Japan', 35.6762, 139.6503],
		['Seoul, South Korea', 37.5665, 126.9780], ['Sydney, Australia', -33.8688, 151.2093], ['Melbourne, Australia', -37.8136, 144.9631],
		['Brisbane, Australia', -27.4698, 153.0251], ['Perth, Australia', -31.9505, 115.8605], ['Auckland, New Zealand', -36.8485, 174.7633],
		['Sao Paulo, Brazil', -23.5505, -46.6333], ['Rio de Janeiro, Brazil', -22.9068, -43.1729], ['Buenos Aires, Argentina', -34.6037, -58.3816],
		['Santiago, Chile', -33.4489, -70.6693], ['Lima, Peru', -12.0464, -77.0428], ['Bogota, Colombia', 4.7110, -74.0721],
		['Caracas, Venezuela', 10.4806, -66.9036], ['Port of Spain, Trinidad and Tobago', 10.6603, -61.5086], ['Georgetown, Guyana', 6.8013, -58.1551],
		['Paramaribo, Suriname', 5.8520, -55.2038], ['Panama City, Panama', 8.9824, -79.5199], ['Havana, Cuba', 23.1136, -82.3666],
		['Kingston, Jamaica', 17.9714, -76.7936]
	];

	/** Lowercase, strip accents and punctuation (including the Arabic comma and semicolon), collapse spaces ("D.C." -> "dc", "Sao Paulo" with accents -> "sao paulo"). */
	function normalizeText(text) {
		var s = String(text || '').toLowerCase();
		if (s.normalize) {
			// Combining diacritical marks, escaped so the file stays plain ASCII.
			s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
		}
		return s.replace(/\./g, '').replace(/[,;:()'"\-\u060c\u061b]/g, ' ').replace(/\s+/g, ' ').trim();
	}

	/** Other names for listed cities, applied to the start of the query: alias -> city name in CITIES (normalized). */
	var CITY_ALIASES = {
		'nyc': 'new york', 'new york city': 'new york', 'manhattan': 'new york', 'la': 'los angeles', 'sf': 'san francisco',
		'philly': 'philadelphia', 'vegas': 'las vegas', 'saint': 'st', 'ft': 'fort', 'mecca': 'makkah', 'makka': 'makkah',
		'medina': 'madinah', 'madina': 'madinah', 'al madinah': 'madinah', 'new delhi': 'delhi', 'bombay': 'mumbai',
		'calcutta': 'kolkata', 'madras': 'chennai', 'bangalore': 'bengaluru', 'kiev': 'kyiv', 'jiddah': 'jeddah',
		'al quds': 'jerusalem', 'sao paolo': 'sao paulo'
	};

	/**
	 * Region and country names typed after the city -> the abbreviation used in CITIES labels.
	 * Multi-word names are matched before shorter ones.
	 */
	var REGION_ALIASES = {
		'alabama': 'al', 'alaska': 'ak', 'arizona': 'az', 'arkansas': 'ar', 'california': 'ca', 'colorado': 'co', 'connecticut': 'ct',
		'delaware': 'de', 'district of columbia': 'dc', 'florida': 'fl', 'georgia': 'ga', 'hawaii': 'hi', 'idaho': 'id', 'illinois': 'il',
		'indiana': 'in', 'iowa': 'ia', 'kansas': 'ks', 'kentucky': 'ky', 'louisiana': 'la', 'maine': 'me', 'maryland': 'md',
		'massachusetts': 'ma', 'michigan': 'mi', 'minnesota': 'mn', 'mississippi': 'ms', 'missouri': 'mo', 'montana': 'mt',
		'nebraska': 'ne', 'nevada': 'nv', 'new hampshire': 'nh', 'new jersey': 'nj', 'new mexico': 'nm', 'new york': 'ny',
		'north carolina': 'nc', 'north dakota': 'nd', 'ohio': 'oh', 'oklahoma': 'ok', 'oregon': 'or', 'pennsylvania': 'pa',
		'rhode island': 'ri', 'south carolina': 'sc', 'south dakota': 'sd', 'tennessee': 'tn', 'texas': 'tx', 'utah': 'ut',
		'vermont': 'vt', 'virginia': 'va', 'washington': 'wa', 'west virginia': 'wv', 'wisconsin': 'wi', 'wyoming': 'wy',
		'ontario': 'on', 'quebec': 'qc', 'british columbia': 'bc', 'alberta': 'ab', 'manitoba': 'mb', 'saskatchewan': 'sk',
		'nova scotia': 'ns', 'united states of america': 'usa', 'united states': 'usa', 'america': 'usa', 'us': 'usa',
		'united kingdom': 'uk', 'great britain': 'uk', 'britain': 'uk', 'england': 'uk', 'scotland': 'uk', 'wales': 'uk', 'gb': 'uk',
		'united arab emirates': 'uae', 'emirates': 'uae', 'ksa': 'saudi arabia', 'turkiye': 'turkey', 'holland': 'netherlands'
	};
	var REGION_KEYS = Object.keys(REGION_ALIASES).sort(function (a, b) { return b.length - a.length; });

	/** Replace region names in the text after the city with label abbreviations; drop postal codes. */
	function regionTokens(text) {
		var s = ' ' + text + ' ';
		REGION_KEYS.forEach(function (key) {
			s = s.split(' ' + key + ' ').join(' ' + REGION_ALIASES[key] + ' ');
		});
		return s.trim().split(' ').filter(function (token) {
			return token && !/^\d+$/.test(token);
		});
	}

	/** Apply CITY_ALIASES to the start of a normalized query. */
	function expandAlias(q) {
		var keys = Object.keys(CITY_ALIASES).sort(function (a, b) { return b.length - a.length; });
		for (var i = 0; i < keys.length; i++) {
			if (q === keys[i] || q.indexOf(keys[i] + ' ') === 0) {
				return CITY_ALIASES[keys[i]] + q.slice(keys[i].length);
			}
		}
		return q;
	}

	var index = null;

	function buildIndex() {
		index = CITIES.map(function (row) {
			var full = normalizeText(row[0]);
			return { label: row[0], lat: row[1], lng: row[2], full: full, tokens: full.split(' '), city: normalizeText(row[0].split(',')[0]) };
		});
	}

	/** Every token in `tail` is a whole word of the city's label ("windsor ca" must not match "windsor on canada"). */
	function tailMatches(c, tail) {
		var tokens = regionTokens(tail);
		return tokens.length > 0 && tokens.every(function (token) {
			return c.tokens.indexOf(token) !== -1;
		});
	}

	/**
	 * Find a city in the built-in list. Returns {lat, lng, label} or null.
	 * CITIES is ordered so that the larger city wins when a bare name is ambiguous.
	 */
	function findCity(query) {
		var q = expandAlias(normalizeText(query));
		if (!q) {
			return null;
		}
		if (!index) {
			buildIndex();
		}
		var tests = [
			function (c) { return c.full === q; },
			function (c) { return c.city === q; },
			function (c) { return q.indexOf(c.city + ' ') === 0 && tailMatches(c, q.slice(c.city.length + 1)); },
			// Unfinished names ("chic"); three letters minimum so "la" or "me" never pick an arbitrary city.
			function (c) { return q.length >= 3 && c.full.indexOf(q) === 0; }
		];
		for (var t = 0; t < tests.length; t++) {
			for (var i = 0; i < index.length; i++) {
				if (tests[t](index[i])) {
					return { lat: index[i].lat, lng: index[i].lng, label: index[i].label };
				}
			}
		}
		return null;
	}

	/**
	 * Parse coordinates typed by the user. Returns {lat, lng, label} or null.
	 *
	 * Accepts "40.71, -74.01", "40.71 -74.01", "40.71N 74.01W" (degree signs are ignored), and decimal
	 * commas separated by a space or semicolon ("40,71 -74,01", "40,71; -74,01"). A bare "40,71" is
	 * rejected: it is most likely one number written with a decimal comma, not two coordinates.
	 */
	function parseCoordinates(text) {
		var s = String(text || '').trim().toUpperCase().replace(/\u00b0/g, ' ').replace(/\s+/g, ' ');
		var num = '([+-]?\\d{1,3}(?:\\.\\d+)?)';
		var dotted = s.match(new RegExp('^' + num + ' ?([NS]?)( ?[,;] ?| )' + num + ' ?([EW]?)$'));
		var m = dotted;

		if (dotted && dotted[3] === ',' && /^\d+$/.test(dotted[1]) && /^\d+$/.test(dotted[4])) {
			return null;
		}
		if (!m) {
			var comma = '([+-]?\\d{1,3},\\d+)';
			m = s.match(new RegExp('^' + comma + ' ?([NS]?)( ?; ?| )' + comma + ' ?([EW]?)$'));
			if (!m) {
				return null;
			}
			m[1] = m[1].replace(',', '.');
			m[4] = m[4].replace(',', '.');
		}

		var lat = parseFloat(m[1]);
		var lng = parseFloat(m[4]);
		if (m[2]) {
			lat = m[2] === 'S' ? -Math.abs(lat) : Math.abs(lat);
		}
		if (m[5]) {
			lng = m[5] === 'W' ? -Math.abs(lng) : Math.abs(lng);
		}
		return isValid(lat, lng) ? { lat: lat, lng: lng, label: lat.toFixed(4) + ', ' + lng.toFixed(4) } : null;
	}

	/** City labels for the input's datalist. */
	function cityLabels() {
		return CITIES.map(function (row) { return row[0]; });
	}

	/* ------------------------------------------------------------------ */
	/* OpenStreetMap Nominatim (optional, disabled by default)             */
	/* Usage policy: max 1 request/second, no autocomplete, attribution,   */
	/* identify the application (browser sends the site Referer).          */
	/* ------------------------------------------------------------------ */

	var NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
	var MIN_INTERVAL_MS = 1100; // > 1 second between requests, with margin.
	var lastRequestAt = 0;
	var queue = Promise.resolve();

	function wait(ms) {
		return new Promise(function (resolve) {
			root.setTimeout(resolve, ms);
		});
	}

	/**
	 * Look up a place. Requests are serialized and spaced at least 1.1 s apart.
	 * Only made on explicit submit (never while typing). Nothing is cached or stored.
	 * Resolves {lat, lng, label} or null; rejects on network/service errors.
	 */
	function searchNominatim(query, language) {
		var q = String(query || '').trim().slice(0, 120);

		var run = function () {
			var delay = Math.max(0, lastRequestAt + MIN_INTERVAL_MS - Date.now());
			return wait(delay).then(function () {
				lastRequestAt = Date.now();
				var url = NOMINATIM_URL + '?format=jsonv2&limit=1&addressdetails=0&q=' + encodeURIComponent(q) +
					(language ? '&accept-language=' + encodeURIComponent(language) : '');
				var controller = typeof root.AbortController === 'function' ? new root.AbortController() : null;
				var timer = controller ? root.setTimeout(function () { controller.abort(); }, 10000) : null;

				return root.fetch(url, {
					method: 'GET',
					headers: { Accept: 'application/json' },
					credentials: 'omit',
					cache: 'no-store',
					referrerPolicy: 'strict-origin-when-cross-origin',
					signal: controller ? controller.signal : undefined
				}).then(function (res) {
					if (timer) {
						root.clearTimeout(timer);
					}
					if (!res.ok) {
						throw new Error('nominatim-' + res.status);
					}
					return res.json();
				}).then(function (data) {
					if (!Array.isArray(data) || !data.length) {
						return null;
					}
					var lat = parseFloat(data[0].lat);
					var lng = parseFloat(data[0].lon);
					if (!isValid(lat, lng)) {
						return null;
					}
					var name = String(data[0].display_name || q).split(',').slice(0, 3).join(',');
					return { lat: lat, lng: lng, label: name };
				}, function (err) {
					if (timer) {
						root.clearTimeout(timer);
					}
					throw err;
				});
			});
		};

		var result = queue.then(run, run);
		queue = result.catch(function () {});
		return result;
	}

	KZQF.location = {
		getPosition: getPosition,
		findCity: findCity,
		parseCoordinates: parseCoordinates,
		cityLabels: cityLabels,
		searchNominatim: searchNominatim,
		normalizeText: normalizeText,
		NOMINATIM_MIN_INTERVAL_MS: MIN_INTERVAL_MS
	};
}(window));
