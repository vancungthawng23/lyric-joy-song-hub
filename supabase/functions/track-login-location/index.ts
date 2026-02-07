import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Validate IPv4 or IPv6 format
function isValidIp(ip: string): boolean {
  // IPv4
  const ipv4Regex = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (ipv4Regex.test(ip)) {
    return ip.split('.').every(octet => {
      const num = parseInt(octet, 10);
      return num >= 0 && num <= 255;
    });
  }
  // IPv6 (simplified check)
  const ipv6Regex = /^([0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}$/;
  return ipv6Regex.test(ip);
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    
    // Create client with user's auth token
    const supabaseClient = createClient(supabaseUrl, supabaseServiceKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    // Get the user from the token
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      throw new Error("Invalid user token");
    }

    // Get client IP - prefer x-real-ip (set by reverse proxy), then x-forwarded-for
    // Note: In Supabase Edge Functions, these headers are set by the infrastructure
    // and are more trustworthy than in a direct-to-server scenario
    const rawIp = req.headers.get("x-real-ip") ||
                  req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
                  "unknown";

    // Validate IP format to prevent injection
    const clientIp = isValidIp(rawIp) ? rawIp : "unknown";

    // Use ip-api.com for geolocation (free, no API key needed)
    let locationData = {
      country: null as string | null,
      country_code: null as string | null,
      region: null as string | null,
      city: null as string | null,
    };

    if (clientIp !== "unknown" && clientIp !== "127.0.0.1") {
      try {
        const geoResponse = await fetch(`http://ip-api.com/json/${encodeURIComponent(clientIp)}?fields=status,country,countryCode,regionName,city`);
        const geoData = await geoResponse.json();
        
        if (geoData.status === "success") {
          locationData = {
            country: geoData.country,
            country_code: geoData.countryCode,
            region: geoData.regionName,
            city: geoData.city,
          };
        }
      } catch (geoError) {
        console.error("Geolocation error:", geoError);
      }
    }

    // Use service role client to insert the login record
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);
    
    const { error: insertError } = await serviceClient
      .from("user_logins")
      .insert({
        user_id: user.id,
        country: locationData.country,
        country_code: locationData.country_code,
        region: locationData.region,
        city: locationData.city,
        ip_address: clientIp,
      });

    if (insertError) {
      console.error("Insert error:", insertError);
      throw insertError;
    }

    return new Response(
      JSON.stringify({ success: true, location: locationData }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
