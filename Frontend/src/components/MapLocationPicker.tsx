"use client"

import React, { useState, useEffect, useRef } from "react"
import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet"
import { Button } from "@/components/ui/button"
import { X, Crosshair, Search, MapPin } from "lucide-react"
import { SkyMoveLogoMark } from "@/components/SkyMoveLogoLoader"
import "leaflet/dist/leaflet.css"
import L from "leaflet"

// Fix for default marker icon in React Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
})

interface Props {
  open: boolean
  onClose: () => void
  initialAddress?: string
  onSelect: (payload: { address: string; lat: number; lng: number }) => void
}

interface SearchResult {
  place_id: number
  lat: string
  lon: string
  display_name: string
  type: string
  importance: number
}

// Component to handle map clicks
function MapClickHandler({ onClick }: { onClick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click: (e) => {
      onClick(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

export default function MapLocationPicker({ open, onClose, initialAddress, onSelect }: Props) {
  const [query, setQuery] = useState(initialAddress || "")
  const [marker, setMarker] = useState<{ lat: number; lng: number } | null>(null)
  const [mapCenter, setMapCenter] = useState<[number, number]>([31.5204, 74.3587]) // Lahore coordinates
  const [suggestions, setSuggestions] = useState<SearchResult[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const suggestionsRef = useRef<HTMLDivElement>(null)

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionsRef.current && !suggestionsRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Search for suggestions as user types
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current)
    }

    if (query.trim().length < 3) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }

    setIsSearching(true)

    searchTimeoutRef.current = setTimeout(async () => {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`
        )
        const data: SearchResult[] = await response.json()
        setSuggestions(data)
        setShowSuggestions(data.length > 0)
      } catch (error) {
        console.error("Error fetching suggestions:", error)
        setSuggestions([])
      } finally {
        setIsSearching(false)
      }
    }, 500) // Debounce for 500ms

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current)
      }
    }
  }, [query])

  const handleMapClick = (lat: number, lng: number) => {
    setMarker({ lat, lng })
    setMapCenter([lat, lng])
  }

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser")
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        setMarker({ lat, lng })
        setMapCenter([lat, lng])
      },
      (error) => {
        console.error("Error getting location:", error)
        alert("Unable to retrieve your location")
      }
    )
  }

  const handleSuggestionClick = (suggestion: SearchResult) => {
    const lat = parseFloat(suggestion.lat)
    const lng = parseFloat(suggestion.lon)
    setMarker({ lat, lng })
    setMapCenter([lat, lng])
    setQuery(suggestion.display_name)
    setShowSuggestions(false)
    setSuggestions([])
  }

  const handleSearch = async () => {
    if (!query.trim()) return

    try {
      setIsSearching(true)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`
      )
      const data = await response.json()

      if (data && data.length > 0) {
        const lat = parseFloat(data[0].lat)
        const lng = parseFloat(data[0].lon)
        setMarker({ lat, lng })
        setMapCenter([lat, lng])
        setQuery(data[0].display_name)
        setShowSuggestions(false)
      } else {
        alert("Location not found")
      }
    } catch (error) {
      console.error("Error searching location:", error)
      alert("Error searching location")
    } finally {
      setIsSearching(false)
    }
  }

  const handleSelect = async () => {
    if (!marker) return

    try {
      // Reverse geocode to get address
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${marker.lat}&lon=${marker.lng}`
      )
      const data = await response.json()
      const address = data.display_name || query || `${marker.lat}, ${marker.lng}`
      
      onSelect({ address, lat: marker.lat, lng: marker.lng })
      onClose()
    } catch (err) {
      console.error("Error reverse geocoding:", err)
      onSelect({ address: query || `${marker.lat}, ${marker.lng}`, lat: marker.lat, lng: marker.lng })
      onClose()
    }
  }

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
      <div className="bg-white w-[min(1000px,95%)] max-h-[90vh] rounded shadow-lg overflow-hidden">
        <div className="flex items-center justify-between p-3 border-b">
          <div className="flex items-center gap-3">
            <div className="font-semibold">Select location</div>
            <div className="text-xs text-gray-500">Click on map or search</div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={useMyLocation}>
              <Crosshair className="w-4 h-4 mr-2" /> Use my location
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <div className="p-3 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="md:col-span-1">
            <div className="relative" ref={suggestionsRef}>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSearch()}
                    onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
                    placeholder="Search address or place"
                    className="w-full px-3 py-2 border rounded pr-8"
                  />
                  {isSearching && (
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 transform">
                      <SkyMoveLogoMark variant="micro" className="scale-90" />
                    </div>
                  )}
                </div>
                <Button onClick={handleSearch} size="sm" disabled={isSearching}>
                  <Search className="w-4 h-4" />
                </Button>
              </div>

              {/* Suggestions Dropdown */}
              {showSuggestions && suggestions.length > 0 && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded shadow-lg max-h-64 overflow-y-auto">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion.place_id}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full px-3 py-2 text-left hover:bg-gray-50 border-b border-gray-100 last:border-b-0 flex items-start gap-2"
                    >
                      <MapPin className="w-4 h-4 text-gray-400 mt-1 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-gray-900 truncate">
                          {suggestion.display_name.split(",")[0]}
                        </div>
                        <div className="text-xs text-gray-500 line-clamp-2">
                          {suggestion.display_name}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-3 text-sm text-gray-600">
              Click on the map to place marker. Use search to find a place.
            </div>
            {marker && (
              <div className="mt-2 text-xs text-gray-500">
                Selected: {marker.lat.toFixed(5)}, {marker.lng.toFixed(5)}
              </div>
            )}
            <div className="mt-4 flex gap-2">
              <Button onClick={handleSelect} disabled={!marker} className="bg-orange-600 hover:bg-orange-700">
                Select
              </Button>
              <Button variant="ghost" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </div>

          <div className="md:col-span-2 h-72 md:h-96">
            <MapContainer
              center={mapCenter}
              zoom={marker ? 14 : 6}
              className="w-full h-full"
              key={`${mapCenter[0]}-${mapCenter[1]}`}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapClickHandler onClick={handleMapClick} />
              {marker && <Marker position={[marker.lat, marker.lng]} />}
            </MapContainer>
          </div>
        </div>
      </div>
    </div>
  )
}





// "use client"

// import React, { useState } from "react"
// import { MapContainer, TileLayer, Marker, useMapEvents } from "react-leaflet"
// import { Button } from "@/components/ui/button"
// import { X, Crosshair } from "lucide-react"
// import "leaflet/dist/leaflet.css"
// import L from "leaflet"

// // Fix for default marker icon in React Leaflet
// delete (L.Icon.Default.prototype as any)._getIconUrl
// L.Icon.Default.mergeOptions({
//   iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
//   iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
//   shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
// })

// interface Props {
//   open: boolean
//   onClose: () => void
//   initialAddress?: string
//   onSelect: (payload: { address: string; lat: number; lng: number }) => void
// }

// // Component to handle map clicks
// function MapClickHandler({ onClick }: { onClick: (lat: number, lng: number) => void }) {
//   useMapEvents({
//     click: (e) => {
//       onClick(e.latlng.lat, e.latlng.lng)
//     },
//   })
//   return null
// }

// export default function MapLocationPicker({ open, onClose, initialAddress, onSelect }: Props) {
//   const [query, setQuery] = useState(initialAddress || "")
//   const [marker, setMarker] = useState<{ lat: number; lng: number } | null>(null)
//   const [mapCenter, setMapCenter] = useState<[number, number]>([31.5204, 74.3587]) // Lahore coordinates

//   const handleMapClick = (lat: number, lng: number) => {
//     setMarker({ lat, lng })
//     setMapCenter([lat, lng])
//   }

//   const useMyLocation = () => {
//     if (!navigator.geolocation) {
//       alert("Geolocation is not supported by your browser")
//       return
//     }
//     navigator.geolocation.getCurrentPosition(
//       (pos) => {
//         const lat = pos.coords.latitude
//         const lng = pos.coords.longitude
//         setMarker({ lat, lng })
//         setMapCenter([lat, lng])
//       },
//       (error) => {
//         console.error("Error getting location:", error)
//         alert("Unable to retrieve your location")
//       }
//     )
//   }

//   const handleSearch = async () => {
//     if (!query.trim()) return

//     try {
//       // Use Nominatim API for geocoding (OpenStreetMap's search service)
//       const response = await fetch(
//         `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`
//       )
//       const data = await response.json()

//       if (data && data.length > 0) {
//         const lat = parseFloat(data[0].lat)
//         const lng = parseFloat(data[0].lon)
//         setMarker({ lat, lng })
//         setMapCenter([lat, lng])
//         setQuery(data[0].display_name)
//       } else {
//         alert("Location not found")
//       }
//     } catch (error) {
//       console.error("Error searching location:", error)
//       alert("Error searching location")
//     }
//   }

//   const handleSelect = async () => {
//     if (!marker) return

//     try {
//       // Reverse geocode to get address
//       const response = await fetch(
//         `https://nominatim.openstreetmap.org/reverse?format=json&lat=${marker.lat}&lon=${marker.lng}`
//       )
//       const data = await response.json()
//       const address = data.display_name || query || `${marker.lat}, ${marker.lng}`
      
//       onSelect({ address, lat: marker.lat, lng: marker.lng })
//       onClose()
//     } catch (err) {
//       console.error("Error reverse geocoding:", err)
//       onSelect({ address: query || `${marker.lat}, ${marker.lng}`, lat: marker.lat, lng: marker.lng })
//       onClose()
//     }
//   }

//   if (!open) return null

//   return (
//     <div className="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center">
//       <div className="bg-white w-[min(1000px,95%)] max-h-[90vh] rounded shadow-lg overflow-hidden">
//         <div className="flex items-center justify-between p-3 border-b">
//           <div className="flex items-center gap-3">
//             <div className="font-semibold">Select location</div>
//             <div className="text-xs text-gray-500">Click on map or search</div>
//           </div>
//           <div className="flex items-center gap-2">
//             <Button variant="ghost" size="sm" onClick={useMyLocation}>
//               <Crosshair className="w-4 h-4 mr-2" /> Use my location
//             </Button>
//             <Button variant="ghost" size="sm" onClick={onClose}>
//               <X className="w-4 h-4" />
//             </Button>
//           </div>
//         </div>

//         <div className="p-3 grid grid-cols-1 md:grid-cols-3 gap-3">
//           <div className="md:col-span-1">
//             <div className="flex gap-2">
//               <input
//                 type="text"
//                 value={query}
//                 onChange={(e) => setQuery(e.target.value)}
//                 onKeyPress={(e) => e.key === "Enter" && handleSearch()}
//                 placeholder="Search address or place"
//                 className="flex-1 px-3 py-2 border rounded"
//               />
//               <Button onClick={handleSearch} size="sm">
//                 Search
//               </Button>
//             </div>

//             <div className="mt-3 text-sm text-gray-600">
//               Click on the map to place marker. Use search to find a place.
//             </div>
//             <div className="mt-4 flex gap-2">
//               <Button onClick={handleSelect} disabled={!marker}>
//                 Select
//               </Button>
//               <Button variant="ghost" onClick={onClose}>
//                 Cancel
//               </Button>
//             </div>
//           </div>

//           <div className="md:col-span-2 h-72 md:h-96">
//             <MapContainer
//               center={mapCenter}
//               zoom={marker ? 14 : 6}
//               className="w-full h-full"
//               key={`${mapCenter[0]}-${mapCenter[1]}`}
//             >
//               <TileLayer
//                 attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
//                 url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
//               />
//               <MapClickHandler onClick={handleMapClick} />
//               {marker && <Marker position={[marker.lat, marker.lng]} />}
//             </MapContainer>
//           </div>
//         </div>
//       </div>
//     </div>
//   )
// }