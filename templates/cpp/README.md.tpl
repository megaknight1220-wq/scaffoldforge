# {{name}}

Requires CMake 3.20+ and a C++17 compiler. Run from the project root.

```sh
cmake -S . -B build
cmake --build build --config Debug
ctest --test-dir build -C Debug --output-on-failure
```
