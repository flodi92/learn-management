I want you to invoke the operations defined in sqlite.development on the following user actions:

## shiftAllDatesBack

When the user sees the overview (ConsoleOverview) either he is asked for the number of task descriptions or he sees the computed statistics he can press "ct".

Then a new view is opened that says: "Data manipulation! How much time do you want to set all timestamps back?"

The user then can input the timespan, e.g. 3d or 5h or 6m

There is another line before the user input in gray that explaines that accepted input format.

Once the user presses enter that change is applied by invoking that method on sqlite.development, the database is reloaded and the user is directed back to the view where he just came from.

## insertResult

Assuming the user sees the following view:

```
  [*] selected: 7 of not learned: 69, learning: 10, learned: 0, for repeat: 0 | 4 days before
  category statistics
    assertion: [*] 1 of 10 3 0 0 | 4d
      relevance statistics
        1: [*] 1 of 4 3 0 0 | 4d
          subject statistics
            anywhere: [*] 1 of 0 2 0 0 | 4d
              task description statistics
                /xyz/: [+] 42% 4d
                > 4 days before: correct
                introduction_anywhere: 42% 4d
            x: [*] 1 of 1 1 0 0 | 4d
            ^:     0 of 2 1 0 0 | 4d
            $:     0 of 3 0 0 0 | 4d
        2:     0 of 1 0 0 0
        3:     0 of 5 0 0 0
    character class: [*] 7 of 29 8 0 0 | 4d
    groups and backreferences:     0 of 15 0 0 0
    quantifier:     0 of 15 0 0 0
    modifier:     0 of 8 0 0 0
```

The user now can input "cn".
Then insertResult is invoked with the timestamp of the current result + 1 minute and correctness '1'.
Then the view is reloaded with new database data and the new result is focused. It should look like this:

```
  [*] selected: 7 of not learned: 69, learning: 10, learned: 0, for repeat: 0 | 4 days before
  category statistics
    assertion: [*] 1 of 10 3 0 0 | 4d
      relevance statistics
        1: [*] 1 of 4 3 0 0 | 4d
          subject statistics
            anywhere: [*] 1 of 0 2 0 0 | 4d
              task description statistics
                /xyz/: [+] 42% 4d
                  4 days before: correct
                > 4 days before: correct
                introduction_anywhere: 42% 4d
            x: [*] 1 of 1 1 0 0 | 4d
            ^:     0 of 2 1 0 0 | 4d
            $:     0 of 3 0 0 0 | 4d
        2:     0 of 1 0 0 0
        3:     0 of 5 0 0 0
    character class: [*] 7 of 29 8 0 0 | 4d
    groups and backreferences:     0 of 15 0 0 0
    quantifier:     0 of 15 0 0 0
    modifier:     0 of 8 0 0 0
```

## changeResultCorrectness

Assuming the user sees the following.

```
...
            anywhere: [*] 1 of 0 2 0 0 | 4d
              task description statistics
                /xyz/: [+] 42% 4d
                  4 days before: correct
                > 4 days before: correct
                introduction_anywhere: 42% 4d
            x: [*] 1 of 1 1 0 0 | 4d
...
```

In that case he can input "cc".
This will toggle the correctness when greater 0.5 it is set to 0 otherwise it is set to 1 using changeResultCorrectness. Then the view is reloaded with new data and he sees the following.

```
...
            anywhere: [*] 1 of 0 2 0 0 | 4d
              task description statistics
                /xyz/: [+] 42% 4d
                  4 days before: correct
                > 4 days before: incorrect
                introduction_anywhere: 42% 4d
            x: [*] 1 of 1 1 0 0 | 4d
...
```

Alternatively he can input "c30%"". Then the correctness value is changed to 0.3

## changeResultTimestamp

Assuming the user sees the following:

```
...
            anywhere: [*] 1 of 0 2 0 0 | 4d
              task description statistics
                /xyz/: [+] 42% 4d
                  4 days before: correct
                > 4 days before: incorrect
                introduction_anywhere: 42% 4d
            x: [*] 1 of 1 1 0 0 | 4d
...
```

Then the user can input "c3d" or "c2h" or "c4m" and changeResultTimestamp is invoked changing the timestamp of that specific result Then assuming he has inputted "c8d" the view is reloaded with new data and the user sees the following.

```
...
            anywhere: [*] 1 of 0 2 0 0 | 4d
              task description statistics
                /xyz/: [+] 42% 4d
                  4 days before: correct
                > 8 days before: incorrect
                introduction_anywhere: 42% 4d
            x: [*] 1 of 1 1 0 0 | 4d
...
```

## general requirements

All methods that are added for the purpose of that implementation described in that prompt which are related to development tools should get a prefix development.

Try to solve that as generic as possible. So logic that is not specific to console inputs or sqlite database can be extracted to the code not in examples folder. Sometimes it might be good to create abstract methods and solve in the example folder.

If the programmer has not provided the development argument in the starter the mentioned shortcuts in this prompt won't have any effect and there should not occure any error.

Clearly separate the logic for those development manipulations from the normal purpose code.
