---
title: Model checking
description: Describe a design as states and actions, and check every state it can reach.
---

Some bugs need three things to happen in an unlucky order. Tests rarely hit that order. A model
checker tries all of them.

You write a small model of the design: its states, what can happen in each, and what must always be
true. The `verify` package visits every state that can be reached. Add it with
`blood pkg add verify --test`.

## A model of an elevator

The rule: the doors are never open while it moves.

```blood title="elevator.blood" deps=verify
namespace elevator

@derive(Eq, Hash, Copy, Show)
struct State { floor: u8, moving: bool, open: bool }

@derive(Eq, Hash, Copy, Show)
enum Action { Open, Close, Start, Arrive }

@derive(Copy)
struct Design { floors: u8 }

impl verify.Model<State, Action> for Design {
    fn init(m: Self, mut out: Vec<State>) {
        out.push(State { floor: 0, moving: false, open: false })
    }

    fn actions(m: Self, s: State, mut out: Vec<Action>) {
        if !s.moving { out.push(.Open) }
        if s.open { out.push(.Close) }
        if !s.moving { out.push(.Start) } // [!code highlight]
        if s.moving { out.push(.Arrive) }
    }

    fn step(m: Self, s: State, a: Action) -> Option<State> {
        match a {
            .Open => .Some(State { open: true, ..s })
            .Close => .Some(State { open: false, ..s })
            .Start => .Some(State { moving: true, ..s })
            .Arrive =>
                .Some(State { moving: false, floor: (s.floor + 1) % m.floors, ..s })
        }
    }

    fn check(m: Self, s: State, mut broken: Vec<verify.FailureId>) {
        if s.moving && s.open {
            broken.push(
                verify.FailureId.invariant("state", .Custom("open while moving")),
            )
        }
    }
}

impl verify.Named<Action> for Design {
    fn action_name(m: Self, a: Action) -> str { "$a" }
}

test "the checker finds the bad order" {
    let spec = verify.spec<Design, State, Action>(Design { floors: 3 })
    let result = spec.try_explore(.{ name: "elevator" })
    assert result.verdict is .Violated { .. }
}
```

There is a mistake: `Start` is offered while the doors are open. Opening and then starting breaks
the rule, and the checker reports that path. With `explore` in place of `try_explore`, the test
fails and prints it.

Fixing the highlighted line makes the design safe. Now `explore` shows that no order of events
breaks the rule:

```blood title="elevator.blood" file=elevator.blood deps=verify
namespace elevator

@derive(Eq, Hash, Copy, Show)
struct State { floor: u8, moving: bool, open: bool }

@derive(Eq, Hash, Copy, Show)
enum Action { Open, Close, Start, Arrive }

@derive(Copy)
struct Design { floors: u8 }

impl verify.Model<State, Action> for Design {
    fn init(m: Self, mut out: Vec<State>) {
        out.push(State { floor: 0, moving: false, open: false })
    }

    fn actions(m: Self, s: State, mut out: Vec<Action>) {
        if !s.moving { out.push(.Open) }
        if s.open { out.push(.Close) }
        if !s.moving && !s.open { out.push(.Start) } // [!code highlight]
        if s.moving { out.push(.Arrive) }
    }

    fn step(m: Self, s: State, a: Action) -> Option<State> {
        match a {
            .Open => .Some(State { open: true, ..s })
            .Close => .Some(State { open: false, ..s })
            .Start => .Some(State { moving: true, ..s })
            .Arrive =>
                .Some(State { moving: false, floor: (s.floor + 1) % m.floors, ..s })
        }
    }

    fn check(m: Self, s: State, mut broken: Vec<verify.FailureId>) {
        if s.moving && s.open {
            broken.push(
                verify.FailureId.invariant("state", .Custom("open while moving")),
            )
        }
    }
}

impl verify.Named<Action> for Design {
    fn action_name(m: Self, a: Action) -> str { "$a" }
}

test "doors stay shut while moving" {
    let spec = verify.spec<Design, State, Action>(Design { floors: 3 })
    spec.explore(.{ name: "elevator", deadlock: true })
    ()
}
```

`deadlock: true` also refuses a state in which nothing can happen.

## The four functions

| Function | Says |
|---|---|
| `init` | Where it can begin |
| `actions` | What can happen in a state |
| `step` | Which state an action leads to |
| `check` | Which rules a state breaks |

Keep the state small. Every extra field multiplies the number of states, so leave out what the rule
does not depend on, and use two or three of a thing in place of a hundred.

## What the answer means

| Verdict | Meaning |
|---|---|
| `Proved` | Every state that can be reached was visited, and all are fine |
| `Bounded` | It stopped at a limit you set. Nothing found so far |
| `Violated` | A rule broke. The witness lists the actions that lead there |
| `Unknown` | It could not decide, with the reason |

`Proved` is about the model. It says nothing about code that does not do what the model says.

## From the model to the code

`spec.conform(space, mut code, ...)` takes every step of the model on the real implementation too,
and compares the two. `spec.linearizable(history, ...)` checks a recorded history of calls made by
several tasks. `spec.liveness(space, ...)` checks rules such as "every request is answered in the
end". The `verify` package's own documentation covers them: run `blood show --docs verify.Spec`.

Good first subjects are anything with several parties and an order of events: a retry that may
arrive twice, a lock that is handed over, a cache that is refreshed while it is read.
