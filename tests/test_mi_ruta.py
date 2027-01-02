from playwright.sync_api import sync_playwright
URL = 'http://127.0.0.1:8775/mi-ruta.html'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=r'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe', headless=True)
    page = browser.new_page(accept_downloads=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(URL)
    page.locator('article.item').first.wait_for()
    assert page.locator('article.item').count() == 428
    first = page.locator('article.item').first
    first.locator('button').first.click()
    first.locator('button').nth(1).click()
    assert page.locator('#saved').inner_text() == '1'
    assert page.locator('#done').inner_text() == '1'
    page.reload()
    page.locator('article.item').first.wait_for()
    assert page.locator('#done').inner_text() == '1'
    page.locator('#filter').select_option('pending')
    assert page.locator('article.item').count() == 0
    with page.expect_download() as download:
        page.locator('#export').click()
    assert download.value.suggested_filename == 'open-school-mi-ruta.json'
    assert errors == [], errors
    print('Mi ruta OK: 428 materiales, guardado, persistencia, filtro, exportación, consola')
    browser.close()
