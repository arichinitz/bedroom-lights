// Bedroom Lights - ESP32 + NeoPixel (WS2812) strip
// Polls the Cloudflare Worker's /state endpoint and fades the strip
// to the brightness (0-10) and color it returns, e.g. "7,ff8800".

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <Adafruit_NeoPixel.h>

const char* ssid = "YOUR_WIFI_NAME";
const char* pass = "YOUR_WIFI_PASSWORD";
const char* url  = "https://lights.chinitzari.workers.dev/state?key=YOUR_REAL_DEVICE_KEY";

const int lightPin = 23;
const int NUM_LEDS = 200;              // must be at least your strip's real LED count (extra is harmless)
const unsigned long POLL_MS = 2000;    // how often to ask the server
const float GAMMA = 1.8;               // raise if low levels look too bright
const float MAX_SCALE = 1.0;           // set to 0.5 if your 5V supply is undersized

Adafruit_NeoPixel strip(NUM_LEDS, lightPin, NEO_GRB + NEO_KHZ800);

int level = 0;                         // 0-10 from server
uint8_t baseR = 255, baseG = 255, baseB = 255;
int targetR = 0, targetG = 0, targetB = 0;
int curR = 0, curG = 0, curB = 0;

unsigned long nextPoll = 0;
unsigned long nextFade = 0;

WiFiClientSecure client;
HTTPClient http;

void computeTarget() {
  float k = pow(level / 10.0, GAMMA) * MAX_SCALE;
  targetR = (int)(baseR * k + 0.5);
  targetG = (int)(baseG * k + 0.5);
  targetB = (int)(baseB * k + 0.5);
}

int stepToward(int cur, int tgt) {
  if (cur < tgt) return min(cur + 3, tgt);
  if (cur > tgt) return max(cur - 3, tgt);
  return cur;
}

void setup() {
  strip.begin();
  strip.clear();
  strip.show();

  Serial.begin(9600);
  Serial.println("NeoPixel Controller Started");

  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, pass);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("Connected, IP: ");
  Serial.println(WiFi.localIP());

  client.setInsecure();   // skips cert verification; acceptable for a light switch
  http.setReuse(true);    // keep the connection open between polls
  http.setTimeout(5000);
}

void loop() {
  unsigned long now = millis();

  if (WiFi.status() != WL_CONNECTED) {
    if ((long)(now - nextPoll) >= 0) {
      Serial.println("WiFi lost, reconnecting...");
      WiFi.disconnect();
      WiFi.begin(ssid, pass);
      nextPoll = now + 5000;
    }
  } else if ((long)(now - nextPoll) >= 0) {
    nextPoll = now + POLL_MS;
    if (http.begin(client, url)) {
      int code = http.GET();
      if (code == 200) {
        String body = http.getString();
        body.trim();                                  // format: "7,ff8800"
        int newLevel = constrain(body.toInt(), 0, 10);
        uint32_t rgb = 0xFFFFFF;
        int comma = body.indexOf(',');
        if (comma >= 0) rgb = strtoul(body.substring(comma + 1).c_str(), NULL, 16);
        uint8_t r = (rgb >> 16) & 0xFF;
        uint8_t g = (rgb >> 8) & 0xFF;
        uint8_t b = rgb & 0xFF;

        if (newLevel != level || r != baseR || g != baseG || b != baseB) {
          level = newLevel;
          baseR = r; baseG = g; baseB = b;
          computeTarget();
          Serial.printf("LEVEL: %d / 10   COLOR: #%06X\n", level, (unsigned)rgb);
        }
      } else {
        Serial.print("Request failed, code: ");
        Serial.println(code);
        client.stop();
      }
      http.end();
    }
  }

  // smooth fade toward the target color/brightness
  if ((long)(now - nextFade) >= 0) {
    nextFade = now + 10;
    if (curR != targetR || curG != targetG || curB != targetB) {
      curR = stepToward(curR, targetR);
      curG = stepToward(curG, targetG);
      curB = stepToward(curB, targetB);
      strip.fill(strip.Color(curR, curG, curB));
      strip.show();
    }
  }
}
