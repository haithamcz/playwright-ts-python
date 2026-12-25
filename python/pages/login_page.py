from playwright.sync_api import Page


class LoginPage:
    def __init__(self, page: Page) -> None:
        self.page = page
        self.heading = page.get_by_role("heading", name="Login", level=1)
        self.email = page.get_by_role("textbox", name="Text field for the login email")
        self.password = page.get_by_role("textbox", name="Text field for the login password")
        self.submit = page.get_by_role("button", name="Login", exact=True)
        self.error = page.get_by_role("main").get_by_role("alert")
        self.account_menu_button = page.get_by_role("button", name="Show/hide account menu")
        self.account_menu = page.get_by_role("menu")

    def goto(self) -> None:
        self.page.goto("/#/login")
        self.heading.wait_for()

    def login(self, email: str, password: str) -> None:
        self.email.fill(email)
        self.password.fill(password)
        self.submit.click()
