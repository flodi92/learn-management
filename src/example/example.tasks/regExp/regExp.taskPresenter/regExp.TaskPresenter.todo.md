Run git show 02ab74b.

---

I want you to implement the usage of RegExpTaskDescription for RegExpTaskPresenter.
See the todos in the corresponding file /src/example/regExp/regExp.taskPresenter/regExpTaskPresenter.ts

Currently all RegExpIntroductionTaskDescription instances are filtered away.

I want the presenter to be able to display and handle them, too, whereas the behaviour for RegExpNormalTaskDescription instances should remain the same as currently.

RegExpIntroductionTaskDescription instances should be displayed in the following way:

```
TaskDescription 1/6: [xyz]
Press enter once you have understood to continue.

Matches any single one of the characters listed in the set, e.g. x, y or z.

My examples ...
```

- At the end of line 1 is the id of the introduction task description, printed in blue
- The second line is gray.
- gray and blue are the same colors as currently used for RegExpNormalTaskDescription
- The fourth line is the description property
- The sixth line is the examples property

When some introduction task description has been answered it should invoke onAnswered with correctness 1 and wasConfusedWith empty array.

Adapt the md file accordingly.

---

Implement a linebreak for display examples.
