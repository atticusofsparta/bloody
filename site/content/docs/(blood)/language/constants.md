---
title: Constants and compile time
description: Name fixed values, and compute tables while the program compiles.
---

## Constants

```blood
const PAGE_SIZE: u64 = 25
const MAX_ROWS: u64 = PAGE_SIZE * 40
const PLANS: [(str, u64); 2] = [("free", 1), ("team", 10)]

test "constants" {
    assert MAX_ROWS == 1000
    assert PLANS[1].0 == "team"
}
```

A constant always states its type. It can use other constants, in any order.

## Calling functions at compile time

A constant can call your own functions. There is no special kind of function for this: any function
works that needs nothing from the outside world.

```blood
fn crc_table() -> [u32; 256] {
    let table: [u32; 256] = [0; 256]
    for i in 0..256u64 {
        let c = i.to_u32()
        for bit in 0..8 {
            c = if c & 1 == 1 { (c >> 1) ^ 0xedb88320 } else { c >> 1 }
        }
        table[i] = c
    }
    table
}

const CRC: [u32; 256] = crc_table()

test "the table is ready when the program starts" {
    assert CRC[1] == 0x77073096
}
```

The compiler runs `crc_table` and puts the result in the program. Maps, vectors and strings work as
well.

A function that reads the clock or a file has that in its signature, so it cannot be used here:

```blood fails=service_wiring
fn now() -> u64 needs { std.sys.Clock } { std.sys.Clock.now() }

const BUILT_AT: u64 = now() // [!code error]
```

## When it goes wrong

A trap at compile time is a compile error in whatever uses the constant.

```blood traps=invalid_const_expression
const LIMIT: u8 = 200 + 100 // [!code error]

test "uses it" {
    assert LIMIT > 0
}
```

```console output
$ blood test
...
refused ex.uses it: [expand] rejected invalid_const_expression: integer_overflow (ex:ex.LIMIT) (in main.blood:3:1)
...
```

`blood check` alone does not compute constants, so such a mistake shows up in `blood test` or
`blood build`.

Compile-time code stops after 50 million steps or a million allocations, so a loop that never ends
does not hang the compiler. For a table that needs more, put
[`@budget`](../performance/budgets.md) on the function.
