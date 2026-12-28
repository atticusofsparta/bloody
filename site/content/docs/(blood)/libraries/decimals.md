---
title: Money and decimals
description: Calculate with exact decimal numbers, round once and on purpose, and split an amount without losing a cent.
icon: calculator
---

After this page you can calculate prices without the small errors that come with floating-point numbers.

```add
decimal
```

An `f64` cannot hold 0.1 exactly, so sums of prices drift. A `Decimal` holds up to 28 digits after the
point as they are written.

## Calculate a price

```blood title="invoice.blood" deps=decimal
/// The price of `quantity` pieces with tax, in whole cents.
pub fn line_total(price: decimal.Decimal, quantity: u64, tax: decimal.Decimal) -> decimal.Decimal
    fails { decimal.InvalidScale, std.Overflow }
{
    let net = price.checked_mul(decimal.Decimal.from_u64(quantity))?
    net.mul_rounded(decimal.Decimal.ONE.checked_add(tax)?, 2, .HalfEven)?
}

test "three pieces with 19 % tax" {
    let price = decimal.Decimal.parse("19.99")?
    let tax = decimal.Decimal.parse("0.19")?
    assert line_total(price, 3, tax)?.to_str() == "71.36"
}

test "a tenth plus two tenths" {
    let sum = decimal.Decimal.parse("0.1")?.checked_add(decimal.Decimal.parse("0.2")?)?
    assert sum == decimal.Decimal.parse("0.3")?
    assert 0.1f64 + 0.2 != 0.3
}
```

The names begin with `checked_` because each step can fail: a result may need more digits than a
`Decimal` has. Handle that once, at the edge, with `fails`.

Start from text or whole numbers. `Decimal.from_f64` exists, but the number you give it may already be
slightly off.

## Round on purpose

`mul_rounded` and `div_rounded` calculate exactly and round once, to the number of digits you name. Two
rounding steps in a row can give another cent than one.

| Rule | 2.5 becomes | -2.5 becomes |
| --- | --- | --- |
| `.HalfEven` | 2 | -2 |
| `.HalfAwayFromZero` | 3 | -3 |
| `.HalfTowardZero` | 2 | -2 |
| `.AwayFromZero` | 3 | -3 |
| `.TowardZero` | 2 | -2 |
| `.Ceiling` | 3 | -2 |
| `.Floor` | 2 | -3 |

`.HalfEven` goes to the even neighbor, so many rounded amounts do not all drift upward. Banks and
accounting rules often ask for it. `round_dp_with(digits, rule)` rounds a number you already have.

To make sure that nothing is lost, use `rescale_exact` or `div_exact`. They fail instead of rounding.

## Split an amount

A hundred divided by three leaves a cent over. `allocate` gives it to somebody:

```blood title="split.blood" deps=decimal
test "three people share a bill" {
    let bill = decimal.Decimal.parse("100.00")?
    let shares = decimal.Decimal.allocate(bill, [1, 1, 1], 2)?
    assert "${shares[0].to_str()} ${shares[1].to_str()} ${shares[2].to_str()}" == "33.34 33.33 33.33"
    assert decimal.Decimal.sum(shares)? == bill
}

test "one person pays double" {
    let shares = decimal.Decimal.allocate(decimal.Decimal.parse("50.00")?, [2, 1], 2)?
    assert shares[0] == decimal.Decimal.parse("33.33")? && shares[1] == decimal.Decimal.parse("16.67")?
}
```

The numbers in the list are weights. The shares always add up to the amount.

## Compare and store

```blood title="order.blood" deps=decimal
@derive(std.Json, Eq, Show)
pub struct Order { item: str, price: decimal.Decimal }

test "zeros at the end do not matter when comparing" {
    assert decimal.Decimal.parse("1.2")? == decimal.Decimal.parse("1.20")?
    assert decimal.Decimal.parse("1.20")?.to_str() == "1.20"
}

test "an order keeps its price in JSON" {
    let order = Order { item: "tea", price: decimal.Decimal.parse("4.50")? }
    let text = std.json.encode(order)
    assert text == r#"{"item":"tea","price":"4.50"}"#
    assert std.json.decode<Order>(text)? == order
}
```

In JSON a `Decimal` is a string, because many programs read JSON numbers as floating point. Reading
accepts numbers too. In a database, use a text column, or whole cents in an integer column.

## Know when to use something else

- Whole cents in a `u64` or `i64` are enough when you only add and subtract.
- Fractions that never end, like a third, stay exact with the `rational` package.
- Roots, powers and trigonometry are not in `decimal`. Use `f64` for measurements.
