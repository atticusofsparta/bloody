---
title: Namespaces and visibility
description: Split a program over files, call code in other files by its path, and hide what is internal.
---

## Files and namespaces

A `.blood` file says which namespace its definitions belong to. Code elsewhere uses their full path.

```blood title="cart.blood"
namespace shop.cart

pub struct Line { sku: str, cents: u64, quantity: u64 = 1 }

pub fn Line.total(l: Line) -> u64 { l.cents * l.quantity }
```

```blood cont title="checkout.blood"
namespace shop.checkout

pub fn sum(lines: Vec<shop.cart.Line>) -> u64 {
    let cents: u64 = 0
    for line in lines { cents += line.total() }
    cents
}
```

There are no imports. `shop.cart.Line` works from any file, so you can read where a name comes from
on the line that uses it. Inside the same namespace the short name is enough, also across files.

A few everyday names from the standard library, such as `Vec`, `Map`, `Option` and `Ordering`, work
without a path. Everything else in it starts with `std.`, such as `std.num.min`.

## How files, folders and names relate

- One namespace can span several files.
- A `namespace` line applies until the next one in the file, or to its end.
- The order of files does not matter, and there is no list of them to keep. Blood reads every
  `.blood` file of the package.
- By custom, `namespace shop.cart` is in `shop/cart.blood` or `cart.blood` of the package `shop`.
  The compiler does not require it.

## Hiding definitions

Mark what others should use with `pub`, and what they should not with `priv`.

```blood title="session.blood"
namespace shop.session

pub struct Session { pub user: str, priv token: str }

pub fn open(user: str) -> Session {
    Session { user: user.clone(), token: new_token(user) }
}

priv fn new_token(user: str) -> str { "secret-$user" }
```

:::warning[Always write one of the two]
Today a definition with neither word is public. The plan is for it to become private to its package.
Write `pub` or `priv` on anything another file may see, and the change will not affect you.
:::

What `priv` covers depends on where it is:

| On | Hides it from |
|---|---|
| A free function, type or constant | Every other namespace, and other packages |
| A function that belongs to a type, such as `priv fn Session.check` | Every other file |
| A struct field | Other namespaces: they cannot set it, or build the struct |

So a struct with a `priv` field can only be made by functions next to it. That is how to guarantee
that every `Session` went through `open`:

```blood cont fails=privacy_violation title="main.blood"
namespace shop.main

pub fn main() {
    let forged = shop.session.Session { user: "ada", token: "" } // [!code error]
}
```

A test for private code goes in a file of the same namespace, where the code is visible. See
[Tests](../testing/index.md).

## One name, one definition

Two definitions in a namespace cannot share a name, even if one is private and even if they are in
different files. There is no overloading. A test counts too: `test "total"` beside `fn total` is a
`duplicate_definition`.

A name that is also a keyword can be used with `r#` in front, as in `std.r#test.TempDir`.
