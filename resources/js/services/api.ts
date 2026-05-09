const getXsrfToken = () => {
    const match = document.cookie.match(new RegExp('(^|;\\s*)XSRF-TOKEN=([^;]*)'));
    return match ? decodeURIComponent(match[2]) : null;
};

export const apiService = {
    // --- 1. GraphQL API Interna ---
    fetchGraphQL: async (query: string, variables: any = {}) => {
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
        };
        
        const xsrfToken = getXsrfToken();
        if (xsrfToken) {
            headers['X-XSRF-TOKEN'] = xsrfToken;
        }

        const res = await fetch('/graphql', {
            method: 'POST',
            headers,
            body: JSON.stringify({ query, variables })
        });
        
        if (!res.ok) {
            const text = await res.text();
            throw new Error(`HTTP Error: ${res.status} - ${text.substring(0, 100)}`);
        }
        
        const json = await res.json();
        if (json.errors) throw new Error(json.errors[0].message);
        return json.data;
    },

    // --- 2. Nominatim API (Geocoding) ---
    geocode: async (address: string) => {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}`);
        const data = await res.json();
        if (data && data.length > 0) {
            return [parseFloat(data[0].lat), parseFloat(data[0].lon)] as [number, number];
        }
        return null;
    },

    // --- 3. OSRM API (Routing) ---
    getRouteInfo: async (origin: [number, number], dest: [number, number]) => {
        const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${origin[1]},${origin[0]};${dest[1]},${dest[0]}?overview=full&geometries=geojson`);
        const data = await res.json();
        if (data.code === 'Ok' && data.routes.length > 0) {
            return {
                geometry: data.routes[0].geometry,
                distance: data.routes[0].distance, // in meters
                duration: data.routes[0].duration  // in seconds
            };
        }
        return null;
    },

    // --- 4. Open-Meteo API (Weather) ---
    getWeather: async (lat: number, lon: number) => {
        const res = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
        const data = await res.json();
        if (data && data.current_weather) {
            return data.current_weather; // { temperature: 25.1, weathercode: 0, ... }
        }
        return null;
    },

    // --- 5. Sunrise-Sunset API ---
    getSunriseSunset: async (lat: number, lon: number) => {
        const res = await fetch(`https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lon}&formatted=0`);
        const data = await res.json();
        if (data && data.results) {
            return data.results;
        }
        return null;
    }
};
