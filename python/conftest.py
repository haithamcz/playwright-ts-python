"""
Fixtures mirroring src/fixtures/index.ts in the TypeScript framework.

pytest fixtures and Playwright Test fixtures share the same idea (declare what you need,
get it set up and torn down for you); see docs/python-vs-typescript.md for the differences.
"""

import os
import uuid
from collections.abc import Iterator
from dataclasses import dataclass

import pytest
from playwright.sync_api import APIRequestContext, BrowserContext, Page, Playwright

BASE_URL = os.environ.get("BASE_URL", "http://localhost:3000")


@dataclass(frozen=True)
class Customer:
    email: str
    password: str


@dataclass(frozen=True)
class Session:
    token: str
    basket_id: int


@pytest.fixture(scope="session")
def base_url() -> str:
    # pytest-playwright reads this fixture for page.goto("/...")
    return BASE_URL


@pytest.fixture
def browser_context_args(browser_context_args: dict) -> dict:
    # Same app-level preconditions as playwright.config.ts: no cookie banner, English UI.
    host = BASE_URL.split("//")[1].split(":")[0]
    return {
        **browser_context_args,
        "storage_state": {
            "cookies": [
                {"name": n, "value": v, "domain": host, "path": "/"}
                for n, v in (("cookieconsent_status", "dismiss"), ("language", "en"))
            ],
            "origins": [],
        },
    }


@pytest.fixture
def api(playwright: Playwright) -> Iterator[APIRequestContext]:
    ctx = playwright.request.new_context(base_url=BASE_URL)
    yield ctx
    ctx.dispose()


def a_customer() -> Customer:
    uid = uuid.uuid4().hex[:8]
    return Customer(email=f"customer.{uid}@example.test", password=f"Pw-{uuid.uuid4().hex[:16]}")


def register(api: APIRequestContext, customer: Customer):
    return api.post(
        "/api/Users",
        data={
            "email": customer.email,
            "password": customer.password,
            "passwordRepeat": customer.password,
            "securityQuestion": {"id": 1},
            "securityAnswer": "answer",
        },
    )


@pytest.fixture
def registered_customer(api: APIRequestContext) -> Customer:
    customer = a_customer()
    res = register(api, customer)
    assert res.ok, f"precondition: register failed {res.status} {res.text()}"
    return customer


@pytest.fixture
def session(api: APIRequestContext, registered_customer: Customer) -> Session:
    res = api.post(
        "/rest/user/login",
        data={"email": registered_customer.email, "password": registered_customer.password},
    )
    assert res.ok, f"precondition: login failed {res.status}"
    auth = res.json()["authentication"]
    return Session(token=auth["token"], basket_id=auth["bid"])


@pytest.fixture
def signed_in_page(context: BrowserContext, page: Page, session: Session) -> Page:
    """Same trick as src/fixtures/session.ts: inject the API session once per tab."""
    context.add_cookies([{"name": "token", "value": session.token, "url": BASE_URL}])
    page.add_init_script(
        f"""
        if (!sessionStorage.getItem('__test_session_injected')) {{
          sessionStorage.setItem('__test_session_injected', '1');
          localStorage.setItem('token', {session.token!r});
          sessionStorage.setItem('bid', '{session.basket_id}');
        }}
        """
    )
    return page


@pytest.fixture
def seed_basket(api: APIRequestContext, session: Session) -> Iterator:
    """Factory fixture: add products by name; removes them after the test (yield = teardown)."""
    headers = {"Authorization": f"Bearer {session.token}"}
    created: list[int] = []

    def add(product_name: str, quantity: int = 1) -> None:
        products = api.get("/rest/products/search", params={"q": product_name}).json()["data"]
        product = next(p for p in products if p["name"] == product_name)
        res = api.post(
            "/api/BasketItems",
            headers=headers,
            data={"ProductId": product["id"], "BasketId": str(session.basket_id), "quantity": quantity},
        )
        assert res.ok, f"precondition: add to basket failed {res.status}"
        created.append(res.json()["data"]["id"])

    yield add
    for item_id in reversed(created):
        api.delete(f"/api/BasketItems/{item_id}", headers=headers)
