import getpass
import urllib.request
import urllib.error

key = getpass.getpass("Enter your NEW OpenWeather API key: ")

url = (
    "https://tile.openweathermap.org/map/"
    "clouds_new/7/69/49.png"
    f"?appid={key}"
)

try:
    request = urllib.request.Request(url)
    with urllib.request.urlopen(request, timeout=20) as response:
        print("HTTP status:", response.status)
        print("Content type:", response.headers.get("Content-Type"))
        print("Weather tile test successful!")
except urllib.error.HTTPError as error:
    print("HTTP error:", error.code)
    print(error.read(300).decode("utf-8", errors="replace"))
except Exception as error:
    print("Connection error:", error)
