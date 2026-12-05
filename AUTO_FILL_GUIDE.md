# Intelligent Auto-Fill Guide

## Overview

The bot now features **intelligent auto-fill** that can automatically answer questions during the LinkedIn Easy Apply process, even when you don't have pre-configured answers in `questions.yaml`.

## How It Works

The bot follows this priority order when encountering a question:

1. **Pre-configured answers** (questions.yaml) - Highest priority
2. **Smart defaults** (built-in logic for common patterns)
3. **Auto-fill rules** (config.yaml) - NEW FEATURE
4. **Fallback values** (last resort - uses "8" for text fields)

## Configuration

### Auto-Fill Rules Location

All auto-fill rules are configured in `config.yaml` under the `auto_fill_rules` section:

```yaml
auto_fill_rules:
  radio_buttons:    # Rules for radio button questions
  dropdowns:        # Rules for dropdown questions
  text_inputs:      # Rules for text input questions
```

### Rule Structure

Each rule consists of:
- **keywords**: A list of words/phrases to match in the question
- **select** (for radio/dropdown): The answer to select (supports fuzzy matching)
- **answer** (for text inputs): The text to enter

### Example Rules

#### Radio Button Rules
```yaml
radio_buttons:
  - keywords: ["sponsorship", "visa", "require sponsorship"]
    select: "No"

  - keywords: ["authorized to work", "legally authorized"]
    select: "Yes"
```

**How it works:**
- Question: "Do you require visa sponsorship now or in the future?"
- Matches keywords: "sponsorship", "visa"
- Bot selects radio button containing "No"

#### Dropdown Rules
```yaml
dropdowns:
  - keywords: ["years of experience", "how many years"]
    select: "8"

  - keywords: ["education", "highest level", "degree"]
    select: "Master"
```

**How it works:**
- Question: "How many years of experience do you have with Python?"
- Matches keywords: "how many years", "experience"
- Bot searches dropdown for option containing "8" (e.g., "5-7 years", "8+ years")
- Uses fuzzy matching to find closest option

#### Text Input Rules
```yaml
text_inputs:
  - keywords: ["website", "portfolio url"]
    answer: "N/A"

  - keywords: ["reference", "references available"]
    answer: "Available upon request"
```

## Fuzzy Matching

The bot uses **fuzzy matching** to handle variations:

- Rule: `select: "No"` → Matches "No", "No, I do not", "Not applicable"
- Rule: `select: "Master"` → Matches "Master's Degree", "Master's", "Masters"
- Rule: `select: "8"` → Matches "8 years", "5-8 years", "8+ years"

## Logging

The bot provides detailed logging for all auto-fill actions:

```
[Auto-fill rule match] Found radio_buttons rule for 'Do you require sponsorship?': 'No'
[Auto-fill] Filling radio button for: 'Do you require sponsorship?' with rule: 'No'
[Auto-fill SUCCESS] Selected radio button: 'No'
```

You can review what was auto-filled in:
- Console output (real-time)
- Log files in `./logs/` directory
- `unanswered_questions.yaml` (tracks questions without exact matches)

## Customizing Rules

### Adding New Rules

1. Open `config.yaml`
2. Navigate to `auto_fill_rules` section
3. Add your rule under the appropriate category
4. Test with a dry run

**Example: Adding a rule for travel questions**

```yaml
radio_buttons:
  - keywords: ["willing to travel", "travel required"]
    select: "Up to 25%"
```

### Removing Rules

Simply delete or comment out the rule in `config.yaml`:

```yaml
# - keywords: ["willing to travel"]
#   select: "No"
```

### Modifying Rules

Change the `select` or `answer` value to match your preference:

```yaml
# Before
- keywords: ["sponsorship"]
  select: "No"

# After (if you DO need sponsorship)
- keywords: ["sponsorship"]
  select: "Yes"
```

## Best Practices

### 1. Be Specific with Keywords

**Good:**
```yaml
- keywords: ["require sponsorship", "visa sponsorship"]
  select: "No"
```

**Less ideal:**
```yaml
- keywords: ["sponsorship"]  # Too broad, might match unintended questions
  select: "No"
```

### 2. Order Matters

Rules are checked in order. Put more specific rules first:

```yaml
radio_buttons:
  # Specific rule first
  - keywords: ["require sponsorship now or in the future"]
    select: "No"

  # General rule second
  - keywords: ["sponsorship"]
    select: "No"
```

### 3. Test Your Rules

Before running the bot on many applications:
1. Test with 1-2 applications
2. Review the logs to see what was auto-filled
3. Adjust rules as needed

### 4. Use Pre-configured Answers When Possible

For questions you encounter frequently, add them to `questions.yaml` for faster, more accurate matching.

## Troubleshooting

### "Could not find matching option for rule"

**Problem:** Bot couldn't match your rule to available options

**Solution:** Make your rule more generic or check the log to see what options were available

```yaml
# Too specific
- keywords: ["degree"]
  select: "Master of Science"  # Might not match "Master's Degree"

# Better
- keywords: ["degree"]
  select: "Master"  # Matches more variations
```

### "No rule found for dropdown/radio button"

**Problem:** Question doesn't match any keywords in your rules

**Solution:** Add a new rule or let the question save to `unanswered_questions.yaml` for review

### Auto-fill selecting wrong option

**Problem:** Fuzzy matching selected an incorrect option

**Solution:** Make your rule more specific

```yaml
# Too generic
- keywords: ["experience"]
  select: "Yes"

# More specific
- keywords: ["experience in data analysis"]
  select: "Yes"
```

## Safety Features

### 1. Already-filled Fields
The bot skips fields that already have values to avoid overwriting.

### 2. Unanswered Questions Log
All questions without matches are saved to `unanswered_questions.yaml` for your review.

### 3. Fallback Values
Text inputs default to "8" if no rule matches, allowing the application to proceed.

### 4. Pre-configured Priority
Answers from `questions.yaml` always take priority over auto-fill rules.

## Example Workflow

1. **First run:** Bot encounters 50 questions
   - 30 matched by questions.yaml
   - 15 matched by auto-fill rules
   - 5 saved to unanswered_questions.yaml

2. **Review:** Check `unanswered_questions.yaml`
   ```yaml
   - keywords: ["TODO"]  # Suggested: how would you
     answer: "TODO"
     # Question: How would you describe your work style?
   ```

3. **Add rules:** Add to config.yaml
   ```yaml
   text_inputs:
     - keywords: ["describe your work style"]
       answer: "Collaborative and detail-oriented"
   ```

4. **Next run:** All 50 questions now handled automatically!

## Default Rules Included

The bot comes with sensible defaults for:
- Work authorization (Yes/No)
- Visa sponsorship (No)
- Diversity questions (Decline to self-identify)
- Experience questions (8 years)
- Education (Master's degree)
- Travel willingness (No / Up to 25%)
- Remote work preference (Yes)

**Customize these to match your profile!**

## Advanced Tips

### Using Config Variables

You can reference other config values:

```yaml
text_inputs:
  - keywords: ["phone", "contact number"]
    answer: "{{phone_number}}"  # Uses phone_number from config
```

(Note: This requires additional implementation - currently not supported)

### Regex-like Matching

For complex patterns, use multiple keyword variations:

```yaml
- keywords: ["how many years", "years of", "years'", "experience with"]
  select: "8"
```

### Context-aware Rules

Add context to your keywords:

```yaml
# Healthcare-specific
- keywords: ["health care", "healthcare", "experience"]
  answer: "0"

# General experience
- keywords: ["years of experience"]
  answer: "10"
```

## Questions?

If you encounter issues or have suggestions:
1. Check the logs in `./logs/` directory
2. Review `unanswered_questions.yaml` for patterns
3. Adjust your rules in `config.yaml`
4. Test with small batches first

Happy applying! 🚀
