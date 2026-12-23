# Fastest Phone Normalizer

[![make.fun](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/bigmaster959-new/phone-normalizer/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984/bigmaster959-new/phone-normalizer/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-fastest-phone-normalizer-bf083984)

Normalizes messy international phone numbers to E.164 (or INVALID)
under the bounty's exact seven-step rule and 46-code table: extension
markers dropped, noise stripped, `+`/`00`/`011` prefixes, ten-digit
North American numbers, one trunk 0 dropped where the table has one,
Italy keeps its 0, national lengths checked exactly.

One pass over the input bytes in `main.ts` (Node 22, built-ins only):
digits collect into a fixed array, the calling-code table is a flat
packed lookup, answers go into a preallocated buffer. It reads the
only file in `/input` (or `$MAKEFUN_INPUT_DIR`) and writes the same
name with `.out` in `/output` (or `$MAKEFUN_OUTPUT_DIR`).

Referral code: `3y5654gr`
