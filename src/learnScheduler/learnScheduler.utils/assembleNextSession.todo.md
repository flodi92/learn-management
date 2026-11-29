I want you to handle introductions for assembeling a session.

There is an attribute isIntroduction on type TaskDescription. All introduction task descriptions should be left out for normal scheduling in the first place. The normal scheduling behaviour is first applied to all TaskDescription instances who do not have true for isIntroduction. When it comes to scheduling TaskDescription instances for the first time with subjects or subject combinations that have never been scheduled in another task and there is a introduction task description that covers that task description the introduction task description is scheduled before that normal task description. The normal Task description might have more subjects than that.

A normal task description and a introduction task description are both counted as 1. So make sure that the output array length is according to the count value.

Run git diff --staged, there is already an implementation for that described feature. However, check if it really works.

Ignore regExp42.sqlite for that prompt.

Update the md file for learnScheduler accordingly
