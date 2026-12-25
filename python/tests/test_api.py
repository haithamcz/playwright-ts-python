import pytest
from playwright.sync_api import APIRequestContext

from conftest import Customer, a_customer, register

pytestmark = pytest.mark.api


def test_registration_creates_customer(api: APIRequestContext) -> None:
    customer = a_customer()

    res = register(api, customer)

    assert res.status == 201
    assert res.json()["data"]["email"] == customer.email
    assert res.json()["data"]["role"] == "customer"


def test_duplicate_email_is_rejected(api: APIRequestContext, registered_customer: Customer) -> None:
    res = register(api, Customer(email=registered_customer.email, password="Another-pass1"))

    assert res.status == 400
    assert res.json()["errors"][0]["message"] == "email must be unique"


def test_wrong_password_returns_401(api: APIRequestContext, registered_customer: Customer) -> None:
    res = api.post("/rest/user/login", data={"email": registered_customer.email, "password": "nope"})

    assert res.status == 401


@pytest.mark.parametrize("term", ["apple", "juice", "banana"])
def test_search_matches_name_or_description(api: APIRequestContext, term: str) -> None:
    products = api.get("/rest/products/search", params={"q": term}).json()["data"]

    assert products, f"expected results for {term!r}"
    for p in products:
        assert term in f"{p['name']} {p['description']}".lower()
