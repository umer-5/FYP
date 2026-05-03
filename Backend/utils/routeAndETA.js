import axios from "axios";

/**
 * Get route polyline and ETA from OpenRouteService
 * @param {Object} origin - {lat, lng}
 * @param {Object} destination - {lat, lng}
 * @param {Array} waypoints - Array of {lat, lng} objects
 * @returns {Object} Route data with polyline, distance, and duration
 */
export const getRouteAndETA = async (origin, destination, waypoints = []) => {
  try {
    const key = process.env.OPENROUTE_API_KEY;

    if (!key) {
      throw new Error("OpenRouteService API key is missing");
    }

    // Validate coordinates are in Pakistan region (helpful debugging)
    const validatePakistanCoords = (coords, label) => {
      const { lat, lng } = coords;
      
      // Check if coordinates are valid numbers
      if (isNaN(lat) || isNaN(lng)) {
        throw new Error(`Invalid coordinates for ${label}: lat=${lat}, lng=${lng}`);
      }

      // Check if in valid global range
      if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
        throw new Error(`Coordinates out of global range for ${label}: lat=${lat}, lng=${lng}`);
      }

      // Check if likely swapped (Pakistan specific)
      if (lng >= 23 && lng <= 37 && lat >= 60 && lat <= 78) {
        console.error(`❌ SWAP DETECTED for ${label}!`);
        console.error(`   Got: lat=${lat}, lng=${lng}`);
        console.error(`   Pakistan coordinates should be: lat ~23-37, lng ~60-78`);
        console.error(`   Your values are reversed! Please fix the coordinate order.`);
        throw new Error(`Coordinates appear to be swapped for ${label}`);
      }

      // Log if coordinates are valid
      if (lat >= 23 && lat <= 37 && lng >= 60 && lng <= 78) {
        console.log(`✅ ${label}: lat=${lat}, lng=${lng} (valid Pakistan region)`);
      } else {
        console.warn(`⚠️ ${label}: lat=${lat}, lng=${lng} (outside Pakistan but valid)`);
      }
    };

    // Validate all coordinates
    validatePakistanCoords(origin, "origin");
    validatePakistanCoords(destination, "destination");
    waypoints.forEach((wp, i) => validatePakistanCoords(wp, `waypoint[${i}]`));

    // Build coordinates array in [lng, lat] format (OpenRouteService requirement)
    const coordinates = [
      [origin.lng, origin.lat]
    ];
    
    if (waypoints.length > 0) {
      waypoints.forEach(wp => {
        coordinates.push([wp.lng, wp.lat]);
      });
    }
    
    coordinates.push([destination.lng, destination.lat]);

    console.log("🗺️ OpenRouteService Route API Request:");
    console.log("   Format: [lng, lat] for each coordinate");
    console.log("   Total coordinates:", coordinates.length);

    const url = `https://api.openrouteservice.org/v2/directions/driving-car`;
    const res = await axios.post(
      url,
      {
        coordinates: coordinates,
        radiuses: coordinates.map(() => 1000),
        instructions: false,
        geometry: true,
        preference: 'fastest',
      },
      {
        headers: {
          'Authorization': key,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        timeout: 15000
      }
    );

    const route = res.data?.routes?.[0];
    
    if (!route) {
      console.error("❌ No route found in response:", JSON.stringify(res.data, null, 2));
      throw new Error("No route found");
    }

    const summary = route.summary;
    const geometry = route.geometry;
    
    // Calculate values
    const distanceValue = summary.distance; // in meters
    const durationValue = summary.duration; // in seconds
    const distanceKm = Math.round((distanceValue / 1000) * 100) / 100;
    const durationMinutes = Math.round(durationValue / 60);

    // Format text similar to Google Maps
    const distanceText = distanceKm >= 1 
      ? `${distanceKm} km` 
      : `${Math.round(distanceValue)} m`;
    
    const hours = Math.floor(durationMinutes / 60);
    const mins = durationMinutes % 60;
    const durationText = hours > 0 
      ? `${hours} hour${hours > 1 ? 's' : ''} ${mins} min${mins !== 1 ? 's' : ''}` 
      : `${mins} min${mins !== 1 ? 's' : ''}`;

    // Extract polyline coordinates from geometry
    // OpenRouteService returns coordinates as [lng, lat], we convert to [lat, lng] for consistency
    const polyline = [];
    if (geometry && geometry.coordinates && Array.isArray(geometry.coordinates)) {
      geometry.coordinates.forEach(coord => {
        // Convert from [lng, lat] to [lat, lng] for frontend compatibility
        polyline.push([coord[1], coord[0]]);
      });
    }

    console.log("✅ Route calculated successfully:");
    console.log("   Distance:", distanceText, `(${distanceValue}m)`);
    console.log("   Duration:", durationText, `(${durationValue}s)`);
    console.log("   Polyline points:", polyline.length);
    console.log("───────────────────────────────────");

    return {
      polyline: polyline, // Array of [lat, lng] for drawing
      distanceText: distanceText,
      durationText: durationText,
      distanceValue: distanceValue, // meters
      durationValue: durationValue, // seconds
    };
  } catch (err) {
    console.error("❌ getRouteAndETA error:");
    if (err.response) {
      console.error("   Status:", err.response.status);
      console.error("   Data:", JSON.stringify(err.response?.data, null, 2));
      
      // Handle specific OpenRouteService errors
      if (err.response.status === 401) {
        console.error("   ⚠️ Authentication failed - check your API key");
      } else if (err.response.status === 403) {
        console.error("   ⚠️ Access forbidden - check your API key permissions");
      } else if (err.response.status === 429) {
        console.error("   ⚠️ Rate limit exceeded - too many requests");
      }
    } else {
      console.error("   Message:", err.message);
    }
    return null;
  }
};