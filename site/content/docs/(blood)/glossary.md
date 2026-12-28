---
title: Glossary
description: What the words mean that Blood uses in its own way.
icon: book
---

| Word | Meaning |
|---|---|
| **Arena** | Memory that is freed all at once at the end of a block. `provide { std.mem.Arena }` opens one. See [Views](./ownership/views.md#memory-for-a-short-while). |
| **Borrow** | To use a value without owning it. Parameters borrow unless they say `move`. See [Ownership](./ownership/index.md). |
| **Budget** | A limit on the steps, allocations or copies of a function, set with `@budget`. See [Budgets](./performance/budgets.md). |
| **Bundle** | Several layers under one name. See [Layers](./effects/layers.md#naming-a-set). |
| **Capability** | Permission for a package to use something of the system, such as files. Listed as `caps` in `package.blood`. |
| **Closure** | A block of code passed to a function, written `{ x => ... }`. See [Closures](./language/closures.md). |
| **Contract** | `requires` and `ensures` on a function: what must hold before and after a call. See [Functions](./language/functions.md). |
| **Derive** | Code that the compiler writes from the shape of a type, asked for with `@derive(...)`. See [Derive](./language/derive.md). |
| **Effect** | What a function does besides returning a value: what it `needs` and how it `fails`. See [What a signature tells you](./effects/index.md). |
| **Failure** | An error listed in `fails`, which a caller must deal with. Compare *trap*. See [Failures](./effects/failures.md). |
| **Fork** | To start a task inside a scope. See [Tasks](./concurrency/index.md). |
| **Layer** | An implementation of a service. See [Layers](./effects/layers.md). |
| **Linear** | Said of a value that must be used up exactly once, such as an open file. See [Values that must be closed](./ownership/linear.md). |
| **Move** | To hand over a value, after which the old name cannot be used. See [Changing and giving away](./ownership/mut-and-move.md). |
| **Namespace** | The name that the definitions of a file live under. See [Namespaces](./language/namespaces.md). |
| **Package** | A folder with a `package.blood` file, which can be used by other packages. |
| **Property test** | A test that makes up its input. See [Property tests](./testing/properties.md). |
| **Provide** | To put layers in place for a block of code. See [Services](./effects/services.md). |
| **Refined type** | A type with a condition, such as `type Percent = u64 where self <= 100`. See [Values and types](./language/values.md). |
| **Scope** | A block that waits for every task started in it. See [Tasks](./concurrency/index.md). |
| **Seed** | The number that decides the random choices of a test. The same seed gives the same run. |
| **Service** | A named set of operations that code can need, without saying who does them. See [Services](./effects/services.md). |
| **Shrinking** | Looking for a smaller input that fails in the same way. See [Property tests](./testing/properties.md). |
| **Tape** | The list of random choices that a property test draws from. It is what makes a failure repeatable. |
| **Token** | The text starting with `bt1_` that repeats one failing test input. |
| **Trait** | Functions that a type promises to have. See [Generics and traits](./language/generics.md). |
| **Trap** | A stop because of a mistake in the program, such as an index past the end. It cannot be caught. Compare *failure*. |
| **View** | A borrow kept in a variable. It locks what it looks at while it is used. See [Views](./ownership/views.md). |
| **Workspace** | Several packages that are checked and built together, listed in `workspace.blood`. |
