# LearningScheduler

## General function

LearningScheduler is a class that selects subjects to be learned during the next learning session aiming to optimize the selection based on analyzing former results.

learnScheduler/learnScheduler.ts is a reimplementation of learnScheduler/learnScheduler.ts that aims for better algorithms.

## Data model to base on the scheduling algorithm

```typescript
// relevant types in model.ts
export interface TaskDescription {
  id: string;
  parents?: string[]; // ids of other TaskDescription instances, parents relationships between all TaskDescription instances build a directed graph
  confusedWith?: string[]; // ids of other TaskDescription instances, related in a way that they could be confused with this TaskDescription
  equalTo?: string[]; // ids of other TaskDescription instances, handled problem is equal to this one
  subjects?: string[]; // list of learning subjects this TaskDescription covers
  categories?: string[]; // list of categories the TaskDescription belongs to
  relevance?: number; // 1 means most relevant TaskDescription, higher number means some edge case to be learnt later on
  complexity?: number; // 1 means least complex, raising complexity with raising numbers
  scale?: number; // The scale of a TaskDescription is a parameter that tunes the difficulty by the mode of examination, e.g. selection of solution or writing the solution.
}

export interface Result {
  id: string; // id of a TaskDescription that has been examined
  correctness: number; // between 0 and 1, 0 means incorrect, 1 means correct, all intermediates possible
}

export type SaveData = TimedResult[];
```

## Optimization targets of scheduling

The scheduling algorithm by assembleNextSession is designed in a way to meet the following optimization targets. Those targets are achieved by scheduling rules which are described in the folder [schedulingRules](./schedulingRules/)

1. Limit the number of learning in progress TaskDescription instances

Learning TaskDescription instances will take some repetitions until the level of mastery has raised to the point where the learner is confident of performing correctly.

To ensure that the learner can focus on a number of learning in progress TaskDescription instances the algorithm should only introduce new TaskDescription instances when others have already reached a certain degree of mastery.
see [learning state priorization](./schedulingRules/prioritizeLearningStates.ts)

2. Assure constant repetition of learning in progress TaskDescription instances

Task description instances once introduced into the learning process should be repeated regularly with low temporal distance until the user has reached a certain level of mastery.
see [learning state priorization](./schedulingRules/prioritizeLearningStates.ts)

3. Avoids unnecessary repetitions

Task description instances that have been answered with a high level of correctness for several times are considered of having a high level of mastery. They should be repeated with higher temporal distance to allow other TaskDescription instances to be learned.
see for [master and halftime](./getMasteryAndHalftime.ts) [learning state priorization](./schedulingRules/prioritizeLearningStates.ts)

4. Repeat learned TaskDescription instances

Task description instances that have already reached a high level of mastery should be repeated from time to time in order to assure they are constantly kept by the learner. In case a repetition is successfull the temporal distance to the next repetition will even be greater. The oposite goes if the repetition shows a low correctness. In that case the repetitions will become more frequent.
see [learning state priorization](./schedulingRules/prioritizeLearningStates.ts)

5. Related TaskDescription instances should be scheduled temporarily close

- two TaskDescription instances are considered related if they have a category in common
- two TaskDescription instances are considered even more related if they are linked with confusedWith
- two TaskDescription instances are considered even more related if they are linked with equalsTo

Exception: A TaskDescription that is related to a scheduled TaskDescription does not necessarily have to be scheduled if the TaskDescription's relevance is higher than the highest relevance of the category
see [learn categories together](./schedulingRules/learnCategoriesTogether.ts)
and [learn linked task descriptions by confusedWith and equalTo together](./schedulingRules/learnLinkedDescriptionsTogether.ts)

6. Do not schedule TaskDescription instances of a lower relavance (greater number) before TaskDescription instances of higher relevance of the same and of other categories have been learnt.
   see [relevance priorization](./schedulingRules/prioritizeByRelevance.ts)

7. Do not schedule TaskDescription instances that have a parent before that parent TaskDescription has been learnt. Parents can be derived from the subjects subset relationship.
   see [learn children after parents](./schedulingRules/learnChildrenAfterParents.ts)

8. A training result of one TaskDescription is considered a result to all its ancestors when it comes to computing the mastery.
   see [mastery is computed with results of children](./schedulingRules/computeMasteryWithResultsOfChildren.ts)

9. Do not schedule TaskDescription instances as long as there are other TaskDescription instances in the same category that have a lower complexity.
   see [complexity priorization](./schedulingRules/prioritizeByComplexity.ts)

10. Schedule introduction TaskDescription instances before one of their subjects is scheduled for the first time in an ordinary task.
    see [inject introductions for new subjects](./schedulingRules/injectIntroductionsForNewSubjects.ts)
    and [no introduction by regular scheduling](./schedulingRules/noIntroductionByRegularScheduling.ts)

11. The scale of a TaskDescription is a parameter that tunes the difficulty by the mode of examination, e.g. selection of solution or writing the solution. A task description that is identical and only differs by scale should not be scheduled in the same session. _@todo The rule is currently to specific to the applied regExp example and needs to be reworked._
    see [same task description of higher scale on different session](./schedulingRules/sameTaskDescriptionOfHigherScaleOnDifferentSession.ts)

## Derived statistics to base the scheduling on

### mastery

The mastery is a value between 0 and 1 and can be computed for a specific day and a specific TaskDescription based on the number of repetitions, their correctness and temporal distance which is extractd from SaveData.

The computation takes the following principles into account.

- The mastery is considered greater if the learner has had a greater number of repetitions with correct results.
- The mastery is considered greater if those repetitions are more resent.
- The mastery is considered greater if there are more correct results underneath the most resent repetitions.
- The mastery is considered greater if more time has passed between repetitions with correct results

A TaskDescription is considered to have been repeated at a specific day when a TimedResult with that specific id appears in SaveData or when another TaskDescription is repeated that has the latter TaskDescription as parent or as indirect ancestor.

### halfTimeDays

halfTimeDays is used to compute the mastery which is computed based on the results, their correctness and temporal distance. It is the estimated time span in days util the learner is only likely to have a 50% chance of giving the right answer.

### number of repetitions

The number of repetitions can be computed for a specific day and a specific TaskDescription based on SavedData.

### learning state

The learning state can be computed for a specific day and a specific TaskDescription based on SavedData.
The learning state can have the following values.

```typescript
// defined in model.ts
export const learningStates = [
  'notLearned', // not examined at all or examined long before without ever having learned
  'learningForRepeat', // in progress of learning (halftime is less than a certain threshold), should be repeated regularely until learned
  'learning', // in progress of learning (halftime is less than a certain threshold) but recently repeated so that currently there is no necessity of repeating
  'learned', // considered to be learned because the user had enough repetitions with correct results, however this is not final. The more time has spent the more likely it is for the learner to have forgotten and needing a repetition
  'forRepeat', // learned some time ago, no repetition since then, so unsure of having kept, should be repeated => if repeated incorrectly then again learned state
] as const;

export type LearningState = (typeof learningStates)[number];
```

### more statistics

More statistics can be defined when ever necessary to find a good implementation strategy for the optimization targets.

## interface

### constructor

LearnScheduler's constructor is invoked with an array of TaskDescription instances. It is just a string array of TaskDescription ids. The LearningScheduler does not concern on what concrete tasks are behind that TaskDescription instances.

### nextSession

The method nextSession requests a subset of the given TaskDescription instances to be learned in the next session which is based on the principles that are defined above. Count defines the number of TaskDescription instances to be put into that session. Time defines when that learning happens. A difference of one means one day.

### recordResults

The method recordResults is invoked once a session is done. The parameter results maps each TaskDescription to the result of examining that task. The result can be understood as level of correctness. It is a number between 0 and 1.
