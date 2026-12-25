import pytest
from playwright.sync_api import Page, expect

from conftest import Customer
from pages.basket_page import BasketPage
from pages.login_page import LoginPage

pytestmark = pytest.mark.ui


def test_customer_can_log_in(page: Page, registered_customer: Customer) -> None:
    login = LoginPage(page)
    login.goto()
    login.login(registered_customer.email, registered_customer.password)

    login.account_menu_button.click()
    expect(login.account_menu).to_contain_text(registered_customer.email)


def test_wrong_password_shows_generic_error(page: Page, registered_customer: Customer) -> None:
    login = LoginPage(page)
    login.goto()
    login.login(registered_customer.email, "definitely-wrong")

    expect(login.error).to_have_text("Invalid email or password.")


def test_seeded_basket_is_shown(signed_in_page: Page, seed_basket) -> None:
    seed_basket("Apple Juice (1000ml)", quantity=2)
    seed_basket("Banana Juice (1000ml)")

    basket = BasketPage(signed_in_page)
    basket.goto()

    expect(basket.rows).to_have_count(2)
    expect(basket.quantity_of("Apple Juice (1000ml)")).to_have_text("2")
