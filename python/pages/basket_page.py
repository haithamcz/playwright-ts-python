from playwright.sync_api import Locator, Page


class BasketPage:
    def __init__(self, page: Page) -> None:
        self.page = page
        self.heading = page.get_by_role("heading", name="Your Basket")
        self.rows = page.get_by_role("table").get_by_role("row").filter(has=page.get_by_role("cell"))

    def goto(self) -> None:
        self.page.goto("/#/basket")
        self.heading.wait_for()

    def quantity_of(self, product: str) -> Locator:
        row = self.rows.filter(has=self.page.get_by_role("cell", name=product, exact=True))
        return row.get_by_role("cell").nth(2)
