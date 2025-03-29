pragma circom 2.0.0;

include "circomlib/circuits/comparators.circom";

template AgeVerification() {
    // Private input: birth date as a Unix timestamp (seconds since Jan 1, 1970)
    signal input birthDate;
    
    // Public input: minimum age required in years
    signal input minAgeYears;
    
    // Public output: whether the person is at least the minimum age
    signal output isOldEnough;
    
    // Fixed current date: January 1, 2025 as a Unix timestamp
    // 1735689600 = Unix timestamp for 2025-01-01T00:00:00Z
    var currentDate = 1735689600;
    
    // Calculate the cutoff date (current date minus minimum age in seconds)
    // 31536000 = seconds in a year (365 days)
    var cutoffDate = currentDate - (minAgeYears * 31536000);
    
    // Check if birth date is before or equal to the cutoff date
    component lessThanOrEqual = LessEqThan(64);
    lessThanOrEqual.in[0] <== birthDate;
    lessThanOrEqual.in[1] <== cutoffDate;
    
    // Output 1 if the person is at least the minimum age, 0 otherwise
    isOldEnough <== lessThanOrEqual.out;
}

component main {public [minAgeYears]} = AgeVerification();
