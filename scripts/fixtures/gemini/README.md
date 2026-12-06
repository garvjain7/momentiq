# Gemini multimodal test fixtures

These public Wikimedia Commons test images are downloaded only for the local API test. The test script sends them to the configured Gemini endpoint through the local Momentiq server; they are not copied into the application or uploaded to Supabase.

- `commons-cat.jpg` — “Cat-portrait.jpg”, photographer Micky, CC BY 2.0: https://commons.wikimedia.org/wiki/File:Cat-portrait.jpg
- `commons-sunset.jpg` — “Sunset ocean.jpg”, Jon Sullivan, public domain: https://commons.wikimedia.org/wiki/File:Sunset_ocean.jpg
- `commons-birthday-cake.jpg` — “Birthday cake with candles.jpg”, Armineaghayan, CC BY-SA 4.0: https://commons.wikimedia.org/wiki/File:Birthday_cake_with_candles.jpg

The Gemini API request is made with image MIME types and binary file contents. The test intentionally does not import, read, or print any API secret.
