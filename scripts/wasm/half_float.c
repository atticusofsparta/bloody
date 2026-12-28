// Conversions between 32- or 64-bit floats and 16-bit floats for wasm32.
//
// Blood's `ui` stores some numbers as 16-bit floats. LLVM turns each conversion into a call
// to one of these routines. Blood 0.0.19 defines them in its own runtime, but its WebAssembly
// builds always link with ThinLTO, and on LLVM 19 to 22 that step drops the definitions before
// the calls to them exist, so the link ends with "undefined symbol: __truncsfhf2". `wasm-ld`
// in this folder adds this file to the link. The definitions are weak: when Blood's own
// survive (LLVM 23), those are used.
//
// A 16-bit float crosses in the low 16 bits of an i32. Rounding is to nearest, ties to even.

typedef unsigned int u32;
typedef unsigned long long u64;

__attribute__((weak)) u32 __truncsfhf2(float a) {
    union { float f; u32 u; } v = { a };
    u32 sign = (v.u >> 16) & 0x8000u;
    u32 mag = v.u & 0x7fffffffu;
    u32 exp = mag >> 23;
    u32 mant = mag & 0x7fffffu;
    if (exp == 255) return sign | (mant == 0 ? 0x7c00u : 0x7e00u | (mant >> 13));
    if (exp > 142) return sign | 0x7c00u;
    if (exp >= 113) {
        u32 half = ((exp - 112) << 10) | (mant >> 13);
        u32 rest = mant & 0x1fffu;
        if (rest > 0x1000u || (rest == 0x1000u && (half & 1))) half += 1;
        return sign | half;
    }
    if (exp < 102) return sign;
    u32 sig = mant | 0x800000u;
    u32 shift = 126 - exp;
    u32 half = sig >> shift;
    u32 rest = sig & ((1u << shift) - 1);
    u32 tie = 1u << (shift - 1);
    if (rest > tie || (rest == tie && (half & 1))) half += 1;
    return sign | half;
}

__attribute__((weak)) u32 __truncdfhf2(double a) {
    union { double d; u64 u; } v = { a };
    u32 sign = (u32)(v.u >> 48) & 0x8000u;
    u64 mag = v.u & 0x7fffffffffffffffull;
    u32 exp = (u32)(mag >> 52);
    u64 mant = mag & 0xfffffffffffffull;
    if (exp == 2047) return sign | (mant == 0 ? 0x7c00u : 0x7e00u | (u32)(mant >> 42));
    if (exp > 1038) return sign | 0x7c00u;
    if (exp >= 1009) {
        u32 half = ((exp - 1008) << 10) | (u32)(mant >> 42);
        u64 rest = mant & 0x3ffffffffffull;
        if (rest > 0x20000000000ull || (rest == 0x20000000000ull && (half & 1))) half += 1;
        return sign | half;
    }
    if (exp < 998) return sign;
    u64 sig = mant | 0x10000000000000ull;
    u32 shift = 1051 - exp;
    u32 half = (u32)(sig >> shift);
    u64 rest = sig & ((1ull << shift) - 1);
    u64 tie = 1ull << (shift - 1);
    if (rest > tie || (rest == tie && (half & 1))) half += 1;
    return sign | half;
}

__attribute__((weak)) float __extendhfsf2(u32 a) {
    u32 sign = (a & 0x8000u) << 16;
    u32 exp = (a >> 10) & 31u;
    u32 mant = a & 0x3ffu;
    u32 out;
    if (exp == 31) {
        out = sign | 0x7f800000u | (mant << 13);
    } else if (exp != 0) {
        out = sign | ((exp + 112) << 23) | (mant << 13);
    } else if (mant == 0) {
        out = sign;
    } else {
        u32 e = 113;
        while ((mant & 0x400u) == 0) { mant <<= 1; e -= 1; }
        out = sign | (e << 23) | ((mant & 0x3ffu) << 13);
    }
    union { u32 u; float f; } v = { out };
    return v.f;
}

__attribute__((weak)) double __extendhfdf2(u32 a) {
    return (double)__extendhfsf2(a);
}
