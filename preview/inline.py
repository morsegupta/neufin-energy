import pathlib
d = pathlib.Path(__file__).parent
css = (d / "out.css").read_text() + (d / "extra.css").read_text()
js = (d / "app.js").read_text().replace("</script", "<\\/script")
head = '<!DOCTYPE html>\n<html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>Neufin Energy Intelligence demo</title><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">'
(d / "app.html").write_text(f'{head}<style>{css}</style></head><body class="min-h-full antialiased"><div id="root"></div><script>{js}</script></body></html>')
print("preview/app.html written")
