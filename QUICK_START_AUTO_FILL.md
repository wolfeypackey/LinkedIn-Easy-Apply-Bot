# Quick Start: Intelligent Auto-Fill

## 🎯 What's New?

Your bot can now **automatically fill in questions** during LinkedIn applications, even if you haven't pre-configured answers!

## 🚀 Quick Start (3 Steps)

### Step 1: Review Default Rules

Open `config.yaml` and scroll to the `auto_fill_rules` section. The bot comes with sensible defaults, but **customize them to match YOUR profile**:

```yaml
auto_fill_rules:
  radio_buttons:
    - keywords: ["sponsorship", "visa"]
      select: "No"  # ← Change to "Yes" if you need sponsorship!

    - keywords: ["authorized to work"]
      select: "Yes"  # ← Verify this is correct for you

  dropdowns:
    - keywords: ["years of experience"]
      select: "8"  # ← Change to YOUR years of experience

    - keywords: ["education", "degree"]
      select: "Master"  # ← Change to "Bachelor" or "PhD" if applicable

  text_inputs:
    - keywords: ["website", "portfolio"]
      answer: "N/A"  # ← Add your website if you have one
```

### Step 2: Run the Bot

```bash
python3 easyapplybot.py
```

Watch the console output for auto-fill actions:

```
[Auto-fill rule match] Found radio_buttons rule for 'Do you require sponsorship?': 'No'
[Auto-fill SUCCESS] Selected radio button: 'No'
```

### Step 3: Review & Refine

After running on a few applications:

1. Check `unanswered_questions.yaml` for questions that weren't answered
2. Add rules for those questions in `config.yaml`
3. Run again with improved coverage!

## 📋 How It Works (Simple Version)

```
Question appears → Check questions.yaml → Not found?
                                            ↓
                         Check auto_fill_rules → Match found?
                                                     ↓
                                            Fill it automatically! ✅
```

## 🎨 Customization Examples

### Example 1: You Need Visa Sponsorship

```yaml
radio_buttons:
  - keywords: ["sponsorship", "visa"]
    select: "Yes"  # Changed from "No" to "Yes"
```

### Example 2: You Have 5 Years Experience

```yaml
dropdowns:
  - keywords: ["years of experience"]
    select: "5"  # Changed from "8" to "5"
```

### Example 3: You Have a Portfolio Website

```yaml
text_inputs:
  - keywords: ["website", "portfolio"]
    answer: "https://myportfolio.com"  # Changed from "N/A"
```

### Example 4: You're Willing to Travel

```yaml
radio_buttons:
  - keywords: ["willing to travel"]
    select: "Yes"  # Or "Up to 50%", etc.
```

## 🛡️ Safety Features

✅ **Won't overwrite** fields you've already filled
✅ **Pre-configured answers** (questions.yaml) always take priority
✅ **Logs everything** so you can review what was auto-filled
✅ **Tracks unanswered** questions for your review

## 🔧 Common Customizations

### For Senior Positions

```yaml
dropdowns:
  - keywords: ["years of experience"]
    select: "15"  # or "10+", "15+", etc.

  - keywords: ["level", "seniority"]
    select: "Senior"
```

### For Remote-Only Job Seekers

```yaml
radio_buttons:
  - keywords: ["willing to relocate"]
    select: "No"

  - keywords: ["remote work", "work remotely"]
    select: "Yes"
```

### For Entry-Level Candidates

```yaml
dropdowns:
  - keywords: ["years of experience"]
    select: "2"  # or "1-3 years", etc.

  - keywords: ["education", "degree"]
    select: "Bachelor"
```

### For Those Who Need Sponsorship

```yaml
radio_buttons:
  - keywords: ["sponsorship", "visa", "require sponsorship"]
    select: "Yes"  # Important!

  - keywords: ["authorized to work"]
    select: "With sponsorship"  # If available as option
```

## 📊 Monitoring Progress

### Check Console Output
Watch for these messages:
- `[Auto-fill SUCCESS]` - Field filled correctly ✅
- `[Auto-fill FAILED]` - Couldn't find matching option ⚠️
- `[No rule found]` - No rule configured for this question 📝

### Check Log Files
Detailed logs in `./logs/` directory show every action taken.

### Check Unanswered Questions
Review `unanswered_questions.yaml` to see what questions need rules:

```yaml
- keywords: ["TODO"]  # Suggested: how would you
  answer: "TODO"
  # Question: How would you describe your work style?
```

Add a rule for it:
```yaml
text_inputs:
  - keywords: ["describe your work style"]
    answer: "Collaborative and results-driven"
```

## 🎓 Pro Tips

1. **Start Conservative**: Test with 5-10 applications first
2. **Check Logs**: Review what was auto-filled to ensure accuracy
3. **Be Specific**: More specific keywords = better matching
4. **Iterate**: Add rules as you discover new question patterns
5. **Use questions.yaml**: For frequently-asked questions, add exact answers there for faster matching

## ❓ Troubleshooting

### "No rule found for dropdown"
**Fix:** Add a rule in `config.yaml` for that question's keywords

### "Could not find matching option"
**Fix:** Make your rule more generic (e.g., "Master's Degree" → "Master")

### Bot selecting wrong option
**Fix:** Make your keywords more specific to avoid false matches

## 📚 More Information

- **AUTO_FILL_GUIDE.md** - Comprehensive documentation
- **IMPLEMENTATION_SUMMARY.md** - Technical details
- **config.yaml** - Your rules (with comments)

## 🎉 You're Ready!

Your bot can now handle unknown questions intelligently. Just:
1. Customize the default rules in `config.yaml`
2. Run the bot
3. Review and refine

Happy job hunting! 🚀
