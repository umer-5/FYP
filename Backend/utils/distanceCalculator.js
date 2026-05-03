import axios from "axios";

/**
 * Calculate total distance (km) between origin → waypoints → destination using OpenRouteService
 * 
 * OpenRouteService expects coordinates in [lng, lat] order for API requests
 * 
 * @param {Object} params
 * @param {Object} params.origin - {lat, lng} object
 * @param {Object} params.destination - {lat, lng} object  
 * @param {Array<Object>} params.waypoints - Array of {lat, lng} objects
 * @returns {Promise<number>} Distance in kilometers
 */
export async function getTotalDistanceKm({ origin, destination, waypoints = [] }) {
  const OPENROUTE_API_KEY = process.env.OPENROUTE_API_KEY;

  if (!OPENROUTE_API_KEY) {
    console.error("❌ OPENROUTE_API_KEY is not set!");
    throw new Error("OpenRouteService API key is missing");
  }

  /**
   * Validate a coordinate object
   * Checks that it has valid lat/lng properties within Earth's bounds
   */
  const validateCoord = (coord, label = "coordinate") => {
    if (!coord || typeof coord !== 'object') {
      throw new Error(`Invalid ${label}: not an object`);
    }

    if (!('lat' in coord) || !('lng' in coord)) {
      throw new Error(`Invalid ${label}: missing lat or lng property`);
    }

    const lat = parseFloat(coord.lat);
    const lng = parseFloat(coord.lng);
    
    if (isNaN(lat) || isNaN(lng)) {
      throw new Error(`Invalid ${label}: lat or lng is not a number`);
    }
    
    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      throw new Error(`${label} out of range: lat=${lat}, lng=${lng}`);
    }
    
    // Pakistan region check (helpful debugging)
    if (lat >= 23 && lat <= 37 && lng >= 60 && lng <= 78) {
      console.log(`✅ ${label}: lat=${lat}, lng=${lng} (valid Pakistan region)`);
    } else if (lng >= 23 && lng <= 37 && lat >= 60 && lat <= 78) {
      // Swapped!
      console.error(`❌ COORDINATE SWAP DETECTED in ${label}!`);
      console.error(`   Got: lat=${lat}, lng=${lng}`);
      console.error(`   This looks swapped! Pakistan lat should be ~23-37, lng should be ~60-78`);
      console.error(`   Your values suggest lat and lng are reversed.`);
      throw new Error(`Coordinates appear to be swapped for ${label}. Please verify lat/lng order.`);
    } else {
      console.warn(`⚠️ ${label}: lat=${lat}, lng=${lng} (outside typical Pakistan region)`);
    }
    
    return { lat, lng };
  };

  /**
   * Convert {lat, lng} to [lng, lat] format required by OpenRouteService
   */
  const toOrsFormat = (coord) => {
    const { lat, lng } = coord;
    return [lng, lat]; // OpenRouteService uses [lng, lat] order
  };

  try {
    // Validate all coordinates
    const validatedOrigin = validateCoord(origin, "origin");
    const validatedDestination = validateCoord(destination, "destination");
    const validatedWaypoints = waypoints
      .filter(w => w != null)
      .map((w, i) => validateCoord(w, `waypoint[${i}]`));

    // Convert to OpenRouteService format [lng, lat]
    const coordinates = [
      toOrsFormat(validatedOrigin),
      ...validatedWaypoints.map(toOrsFormat),
      toOrsFormat(validatedDestination)
    ];
    
    console.log("🧭 OpenRouteService distance calculation:");
    console.log("   Format: [lng, lat] for each coordinate");
    console.log("   Total points:", coordinates.length);
    console.log("📍 Route details:", {
      origin: `${validatedOrigin.lat}, ${validatedOrigin.lng}`,
      waypoints: validatedWaypoints.length,
      destination: `${validatedDestination.lat}, ${validatedDestination.lng}`,
    });

    const url = `https://api.openrouteservice.org/v2/directions/driving-car`;
    
    const response = await axios.post(
      url,
      {
        coordinates: coordinates,
        radiuses: coordinates.map(() => 2000),
        instructions: false,
        geometry: true,
        // geometry_format: "geojson" 
      },
      {
        headers: {
          'Authorization': OPENROUTE_API_KEY,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: 15000 // 15 second timeout
      }
    );

    const route = response.data?.routes?.[0];

    if (!route || !route.summary) {
      console.warn("⚠️ OpenRouteService did not return a valid route");
      console.warn("Response:", JSON.stringify(response.data, null, 2));
      throw new Error("No valid route returned from OpenRouteService");
    }

    const distanceMeters = route.summary.distance;
    const distanceKm = distanceMeters / 1000;
    const roundedKm = Math.round(distanceKm * 100) / 100;

    console.log("✅ Distance calculated successfully:");
    console.log("   Distance:", roundedKm, "km");
    console.log("   Duration:", Math.round(route.summary.duration / 60), "minutes");
    console.log("───────────────────────────────────");

    return roundedKm;
  } catch (err) {
    if (err.response) {
      console.error("❌ OpenRouteService API error:");
      console.error("Status:", err.response.status);
      console.error("Data:", JSON.stringify(err.response.data, null, 2));
      
      if (err.response.data?.error) {
        const errorMsg = err.response.data.error.message || err.response.data.error;
        console.error("Error message:", errorMsg);
      }
    } else if (err.request) {
      console.error("❌ No response received from OpenRouteService");
      console.error("Request config:", err.config);
    } else {
      console.error("❌ Error:", err.message);
    }
    
    throw new Error(`Distance calculation failed: ${err.message}`);
  }
}