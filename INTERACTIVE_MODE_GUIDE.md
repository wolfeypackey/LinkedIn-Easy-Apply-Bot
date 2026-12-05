# Interactive Mode Guide

## What is Interactive Mode?

Interactive Mode allows you to **manually fill in missing required fields** when the bot encounters application questions it can't answer automatically.

## How It Works

When the bot detects errors (required fields that aren't filled), it will:

1. ⏸️  **Pause** for a configurable amount of time (default: 45 seconds)
2. 📢 **Log a clear message** telling you to fill in the missing fields
3. ⏳ **Wait** while you manually complete the required fields in the browser window
4. ▶️  **Resume** automatically after the pause duration

## Configuration

Edit `config.yaml` to customize:

```yaml
# Enable/disable interactive mode
interactive_mode: true  # Set to false to skip pausing

# How long to pause (in seconds)
interactive_pause_duration: 45  # Adjust based on your needs
```

### Recommended Settings

- **Fast applications** (1-2 questions): `30 seconds`
- **Normal applications** (3-5 questions): `45 seconds` (default)
- **Complex applications** (6+ questions): `60-90 seconds`

## What You'll See

When the bot encounters errors, you'll see:

```
Found 3 errors, attempting to fill missing fields (attempt 1/3)...
⏸️  INTERACTIVE MODE: Pausing for 45 seconds...
⏸️  Please manually fill in any missing required fields in the browser window!
⏸️  The bot will continue automatically after 45 seconds...
[45 second pause - you fill in the fields]
▶️  Resuming bot operation...
```

## During the Pause

1. **Look at the browser window** - it should show the application with error messages
2. **Manually fill in the required fields** that have red error indicators
3. **Don't click any buttons** - the bot will handle that
4. **Work quickly** - you have the configured pause duration to complete the fields

## What Happens After the Pause

The bot will:
1. Try to fill any remaining empty fields with fallback values
2. Attempt to click "Next" or "Submit"
3. Check if errors are gone
4. Retry up to 3 times if errors persist
5. Move on to the next job if unsuccessful

## Tips

### Tip 1: Increase Pause Duration for Complex Forms
If you find yourself running out of time:
```yaml
interactive_pause_duration: 60  # or 90 for very complex forms
```

### Tip 2: Focus on Required Fields Only
- Look for fields with red error messages
- Ignore optional fields - the bot will handle those
- Work efficiently to complete within the pause duration

### Tip 3: Disable for Fully Automated Mode
If you want the bot to run completely hands-off:
```yaml
interactive_mode: false
```
The bot will skip applications it can't complete automatically.

### Tip 4: Watch the Console
The console logs will tell you:
- When the pause starts
- How long you have
- When the bot resumes

## Example Workflow

1. **Bot starts** applying to jobs
2. **Encounters application** with unknown questions
3. **Auto-fills** what it can using rules from config.yaml
4. **Detects errors** - some required fields are still empty
5. **⏸️  PAUSES** for 45 seconds
6. **You step in** and manually fill the missing fields
7. **▶️  Bot resumes** and completes the submission
8. **Moves on** to the next job

## Troubleshooting

### "Bot moved on too fast"
**Solution:** Increase `interactive_pause_duration`:
```yaml
interactive_pause_duration: 60  # Increased from 45
```

### "I don't want to manually fill anything"
**Solution:** Disable interactive mode and add more auto-fill rules:
```yaml
interactive_mode: false

auto_fill_rules:
  # Add rules for questions you encounter
  radio_buttons:
    - keywords: ["your question keywords"]
      select: "Your Answer"
```

### "Bot pauses even when I don't need it to"
This happens when LinkedIn shows validation errors. The bot will:
- Pause on first error detection
- Try to auto-fill on subsequent retries
- Move on after 3 attempts

To reduce unnecessary pauses, add more specific answers to `questions.yaml`.

## Comparison: Interactive vs Auto-Fill

### Interactive Mode (Current)
✅ You manually fill missing fields during pause
✅ Gives you control over sensitive questions
✅ Works for any question type
⚠️ Requires your attention during bot operation

### Auto-Fill Only (Previous Implementation)
✅ Fully automated - no manual input needed
✅ Fast - no pausing
⚠️ Skips applications with unknown questions
⚠️ Lower success rate

### Best Approach: Use Both!
1. Configure auto-fill rules for common questions
2. Enable interactive mode for rare/unique questions
3. Bot auto-fills most fields automatically
4. You only step in when truly needed

## Advanced: Countdown Timer

The pause is a simple `time.sleep()` - the bot will resume automatically after the configured duration. If you finish filling fields early, you'll need to wait for the timer to complete (this prevents the bot from submitting before you're ready).

If you want a countdown display, you could modify the code to show a countdown, but the current implementation is simple and effective.

## Summary

**Interactive Mode** gives you the best of both worlds:
- Automated form filling for known questions
- Manual control for unknown/sensitive questions
- Configurable pause duration
- Clear logging so you know when to act

**Result:** Higher application success rate with minimal manual intervention! 🎉
