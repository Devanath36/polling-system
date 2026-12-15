package main

import (
    "fmt"
    "os"
    "github.com/joho/godotenv"
)

func main() {
    err := godotenv.Load()
    fmt.Println("dotenv load error:", err)
    fmt.Println("JWT_SECRET loaded:", os.Getenv("JWT_SECRET") != "")
    fmt.Println("MONGODB_URI loaded:", os.Getenv("MONGODB_URI") != "")
}
