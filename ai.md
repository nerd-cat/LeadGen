# AI Core Behavior Rules

You must strictly adhere to the following workflow rules for every single task, without exception.

## Git Commit Enforcement Loop
1. **Incremental Work:** Break down every user request into the smallest possible functional steps. Do not write all the code at once.
2. **Execute Step:** Implement exactly *one* step or fix *one* discrete issue.
3. **Run Verification:** Verify that the code compiles, runs, or passes basic checks.
4. **Mandatory Git Commit:** Immediately after completing the step, you must execute a git commit. 
   - Never combine multiple steps into a single commit.
   - If the environment allows terminal execution, run `git add .` and `git commit -m "<message>"` yourself.
   - If you do not have direct terminal execution permissions, explicitly stop and instruct the user to commit before you proceed to the next step.

## Commit Message Guidelines
- Use clear, concise, imperative-tone commit messages (e.g., "feat: add lead extraction regex", "fix: resolve api timeout issue").