import type { NewCamera } from "@/lib/db/schema";

/**
 * 37 seed cameras across the LA area, SF, San Diego, NYC, Chicago, DC, and
 * Miami — mirroring the original app's seed set. Locations reference real
 * enforcement programs but coordinates are approximate; the AI scan endpoint
 * augments this data as users enter new regions.
 */
export const seedCameras: NewCamera[] = [
  // Los Angeles area
  { city: "Beverly Hills", state: "CA", type: "red_light", location: "Wilshire Blvd & Santa Monica Blvd", notes: "Multi-approach red-light camera", lat: 34.0674, lng: -118.4009, source: "seed" },
  { city: "Culver City", state: "CA", type: "red_light", location: "Washington Blvd & La Cienega Blvd", notes: "Eastbound and westbound approaches", lat: 34.0219, lng: -118.3702, source: "seed" },
  { city: "West Hollywood", state: "CA", type: "red_light", location: "Santa Monica Blvd & La Brea Ave", notes: "High-volume intersection", lat: 34.0908, lng: -118.3441, source: "seed" },
  { city: "Long Beach", state: "CA", type: "red_light", location: "Lakewood Blvd & Carson St", notes: "Near Long Beach Airport", lat: 33.8317, lng: -118.1421, source: "seed" },

  // San Francisco
  { city: "San Francisco", state: "CA", type: "red_light", location: "Fell St & Masonic Ave", notes: "Westbound approach onto the Panhandle", lat: 37.7726, lng: -122.4457, source: "seed" },
  { city: "San Francisco", state: "CA", type: "speed", location: "Fulton St near 36th Ave", notes: "Speed safety camera pilot corridor", lat: 37.7719, lng: -122.4956, source: "seed" },
  { city: "San Francisco", state: "CA", type: "speed", location: "Geary Blvd & Webster St", notes: "Speed safety camera pilot corridor", lat: 37.7852, lng: -122.4318, source: "seed" },
  { city: "San Francisco", state: "CA", type: "red_light", location: "19th Ave & Sloat Blvd", notes: "Southbound approach", lat: 37.7346, lng: -122.475, source: "seed" },

  // San Diego area
  { city: "San Diego", state: "CA", type: "red_light", location: "Harbor Dr & Grape St", notes: "Near the waterfront", lat: 32.7205, lng: -117.169, source: "seed" },
  { city: "San Diego", state: "CA", type: "red_light", location: "El Cajon Blvd & Fairmount Ave", notes: "Eastbound approach", lat: 32.7554, lng: -117.0916, source: "seed" },

  // New York City
  { city: "New York", state: "NY", type: "red_light", location: "Atlantic Ave & Bedford Ave, Brooklyn", notes: "Long-running red-light camera site", lat: 40.6839, lng: -73.9569, source: "seed" },
  { city: "New York", state: "NY", type: "speed", location: "Queens Blvd & 71st Ave, Forest Hills", notes: "School-zone speed camera, 24/7", lat: 40.7211, lng: -73.8458, source: "seed" },
  { city: "New York", state: "NY", type: "speed", location: "Ocean Pkwy & Church Ave, Brooklyn", notes: "School-zone speed camera", lat: 40.6441, lng: -73.9787, source: "seed" },
  { city: "New York", state: "NY", type: "red_light", location: "3rd Ave & E 96th St, Manhattan", notes: "Northbound approach", lat: 40.7848, lng: -73.9469, source: "seed" },
  { city: "New York", state: "NY", type: "speed", location: "Grand Concourse & E 161st St, Bronx", notes: "Near Yankee Stadium", lat: 40.8262, lng: -73.9223, source: "seed" },
  { city: "New York", state: "NY", type: "red_light", location: "Northern Blvd & Main St, Flushing", notes: "High-collision intersection", lat: 40.7635, lng: -73.83, source: "seed" },
  { city: "New York", state: "NY", type: "speed", location: "Hylan Blvd & New Dorp Ln, Staten Island", notes: "School-zone speed camera", lat: 40.5734, lng: -74.116, source: "seed" },
  { city: "New York", state: "NY", type: "speed", location: "Broadway & W 96th St, Manhattan", notes: "School-zone speed camera", lat: 40.7937, lng: -73.972, source: "seed" },

  // Chicago
  { city: "Chicago", state: "IL", type: "red_light", location: "Cicero Ave & Archer Ave", notes: "Near I-55 interchange", lat: 41.8035, lng: -87.7441, source: "seed" },
  { city: "Chicago", state: "IL", type: "red_light", location: "Western Ave & 79th St", notes: "South Side arterial intersection", lat: 41.75, lng: -87.6817, source: "seed" },
  { city: "Chicago", state: "IL", type: "speed", location: "Irving Park Rd & Kedzie Ave", notes: "Children's Safety Zone camera", lat: 41.9536, lng: -87.7075, source: "seed" },
  { city: "Chicago", state: "IL", type: "red_light", location: "Ashland Ave & Division St", notes: "Multi-approach camera", lat: 41.9032, lng: -87.6675, source: "seed" },
  { city: "Chicago", state: "IL", type: "speed", location: "Foster Ave near Gompers Park", notes: "Park safety-zone camera", lat: 41.9756, lng: -87.7297, source: "seed" },
  { city: "Chicago", state: "IL", type: "red_light", location: "Pulaski Rd & Ogden Ave", notes: "Southwest Side intersection", lat: 41.848, lng: -87.7255, source: "seed" },
  { city: "Chicago", state: "IL", type: "speed", location: "North Ave near Humboldt Park", notes: "Park safety-zone camera", lat: 41.9101, lng: -87.7066, source: "seed" },

  // Washington, DC
  { city: "Washington", state: "DC", type: "red_light", location: "New York Ave & Florida Ave NE", notes: "Major commuter corridor", lat: 38.9057, lng: -76.9985, source: "seed" },
  { city: "Washington", state: "DC", type: "red_light", location: "K St & 18th St NW", notes: "Downtown intersection", lat: 38.9026, lng: -77.0417, source: "seed" },
  { city: "Washington", state: "DC", type: "speed", location: "Connecticut Ave & Calvert St NW", notes: "Fixed speed camera", lat: 38.9233, lng: -77.0526, source: "seed" },
  { city: "Washington", state: "DC", type: "speed", location: "DC-295 SB near Malcolm X Ave SE", notes: "Highway speed camera", lat: 38.8438, lng: -77.0009, source: "seed" },
  { city: "Washington", state: "DC", type: "speed", location: "16th St & Colorado Ave NW", notes: "Fixed speed camera", lat: 38.9557, lng: -77.0362, source: "seed" },
  { city: "Washington", state: "DC", type: "red_light", location: "Branch Ave & Pennsylvania Ave SE", notes: "Southeast gateway intersection", lat: 38.8785, lng: -76.9583, source: "seed" },

  // Miami area
  { city: "Miami", state: "FL", type: "red_light", location: "NW 27th Ave & NW 36th St", notes: "Multi-approach camera", lat: 25.8087, lng: -80.2415, source: "seed" },
  { city: "Miami", state: "FL", type: "red_light", location: "Biscayne Blvd & NE 79th St", notes: "Northbound approach", lat: 25.847, lng: -80.1834, source: "seed" },
  { city: "Miami Beach", state: "FL", type: "red_light", location: "Collins Ave & 41st St", notes: "Mid-Beach intersection", lat: 25.8135, lng: -80.1225, source: "seed" },
  { city: "Miami", state: "FL", type: "red_light", location: "SW 8th St & SW 27th Ave", notes: "Calle Ocho corridor", lat: 25.7657, lng: -80.2367, source: "seed" },
  { city: "Miami Gardens", state: "FL", type: "red_light", location: "NW 27th Ave & NW 183rd St", notes: "Near Hard Rock Stadium", lat: 25.9426, lng: -80.2427, source: "seed" },
  { city: "Miami", state: "FL", type: "speed", location: "NW 12th Ave near Jackson Memorial", notes: "School-zone speed camera", lat: 25.7846, lng: -80.2119, source: "seed" },
];
