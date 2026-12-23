---
{
  "title": "התקנת קלוד קוד ב-Windows: צעד אחרי צעד, כולל Git ו-WSL",
  "slug": "claude-code-windows",
  "date": "2026-12-13",
  "description": "התקנת קלוד קוד ב-Windows לפי התיעוד הרשמי: פקודת PowerShell, האם צריך Git for Windows, Windows רגיל או WSL, בדיקה עם claude doctor ופתרון תקלות נפוצות.",
  "keyword": "התקנת קלוד קוד ב-Windows",
  "category": "התקנה",
  "faq": [
    {"q": "צריך להתקין Node.js כדי להתקין קלוד קוד ב-Windows?", "a": "לא, אם משתמשים במתקין המקורי (הפקודה irm ב-PowerShell). Node.js בגרסה 18 ומעלה נדרש רק למי שבוחר להתקין דרך npm, וזו לא הדרך שהתיעוד ממליץ עליה."},
    {"q": "צריך הרשאות מנהל (Administrator) כדי להתקין?", "a": "לא. לפי התיעוד הרשמי מריצים את פקודת ההתקנה מ-PowerShell או מ-CMD רגילים, וההתקנה נכתבת לתיקיית המשתמש, תחת %USERPROFILE%."},
    {"q": "קלוד קוד עובד בלי Git for Windows?", "a": "כן. Git for Windows אופציונלי. בלעדיו קלוד קוד מריץ פקודות דרך PowerShell. עם Git for Windows הוא משתמש גם ב-Git Bash, שכלי ה-Bash וכלי ה-Monitor צריכים."},
    {"q": "מה עדיף, Windows רגיל או WSL?", "a": "לרוב בעלי העסקים Windows רגיל מספיק: אין צורך בהתקנה נוספת והקבצים נשארים בתיקיות הרגילות. WSL 2 מתאים למי שעובד עם כלים של Linux או צריך sandboxing, שלא נתמך ב-Windows הרגיל."},
    {"q": "אחרי ההתקנה מופיעה השגיאה 'claude' is not recognized. מה עושים?", "a": "ברוב המקרים התיקייה %USERPROFILE%\\.local\\bin לא נמצאת ב-PATH. מוסיפים אותה עם שתי שורות PowerShell מהתיעוד, סוגרים את החלון ופותחים חלון חדש. אם השגיאה הופיעה מיד אחרי עדכון, משחזרים את claude.exe מקובץ הגיבוי."}
  ]
}
---
> התקנת קלוד קוד ב-Windows לוקחת כמה דקות: פותחים PowerShell רגיל (אין צורך בהרשאות מנהל), מריצים `irm https://claude.ai/install.ps1 | iex`, פותחים חלון חדש ובודקים עם `claude --version`. לא צריך Node.js ולא צריך WSL. Git for Windows מומלץ אבל לא חובה, וצריך Windows 10 גרסה 1809 ומעלה במערכת של 64 ביט.

המדריך הזה עוסק רק ב-Windows. התמונה הכללית, כלומר מה זה קלוד קוד (Claude Code), איך עובדים איתו ואילו משימות לתת לו, נמצאת ב[מדריך המרכזי לקלוד קוד](/claude-code/). כאן נעבור על התקנת קלוד קוד ב-Windows לעומק: איזו דרך התקנה לבחור, מה Git for Windows משנה בפועל, איך בודקים שהכול תקין ואיך פותרים את התקלות שחוזרות אצל משתמשי Windows. כל פקודות ההתקנה ופתרון התקלות כאן הועתקו מהתיעוד הרשמי כפי שהוא נראה היום.

הערה לפני שמתחילים: הרבה מדריכים ברשת עדיין אומרים שצריך להתקין Node.js, או ש-WSL הוא חובה. זה כבר לא נכון. לפי [עמוד ההתקנה הרשמי](https://code.claude.com/docs/en/setup), קלוד קוד רץ ישירות על Windows, והמתקין המומלץ לא צריך Node.js בכלל.

## מה צריך לפני התקנת קלוד קוד ב-Windows

שלושה דברים לבדוק מראש:

- **גרסת Windows.** לפי דרישות המערכת: Windows 10 גרסה 1809 ומעלה, או Windows Server 2019 ומעלה. מעבד x64 או ARM64, ולפחות 4GB זיכרון.
- **מערכת של 64 ביט.** קלוד קוד לא תומך ב-Windows של 32 ביט. רוב המחשבים היום הם 64 ביט, אבל יש מלכודת אחת שנפרט בטבלת התקלות.
- **מנוי מתאים.** לפי התיעוד צריך חשבון Pro, Max, Ultra, Team, Enterprise או Console. החשבון החינמי של claude.ai לא כולל קלוד קוד. את המחירים בודקים [בעמוד המחירים הרשמי](https://claude.com/pricing).

לא צריך הרשאות מנהל. ההתקנה נכתבת לתיקיית המשתמש שלכם, ולכן היא עובדת גם במחשב עבודה שבו אין לכם הרשאות Administrator, כל עוד מדיניות האבטחה של הארגון לא חוסמת אותה.

## Windows רגיל או WSL: איך בוחרים

התיעוד מציע שלוש אפשרויות. הטבלה מבוססת על טבלת ההשוואה בעמוד ההתקנה:

| אפשרות | מה צריך | Sandboxing | מתאים ל |
|---|---|---|---|
| Windows רגיל (Native) | כלום. Git for Windows אופציונלי | לא נתמך | קבצים ותוכנות של Windows: אקסל, תיקיות על שולחן העבודה, דוחות |
| WSL 2 | WSL 2 מופעל | נתמך | מי שעובד עם כלים של Linux או רוצה הרצת פקודות בסביבה מבודדת |
| WSL 1 | WSL 1 מופעל | לא נתמך | רק אם WSL 2 לא זמין |

ההמלצה לבעל עסק או למוכר אונליין: **Windows רגיל**. הקבצים שלכם כבר נמצאים בתיקיות של Windows, ואין צורך ללמוד סביבה נוספת. WSL שווה בדיקה רק אם כבר עובדים בו, או אם ה-sandboxing חשוב לכם.

עוד נקודה לטובת Windows הרגיל: עמוד פתרון התקלות מציין שב-WSL, כשהפרויקט נמצא על כונן Windows (בנתיב שמתחיל ב-`/mnt/c/`), החיפוש בקבצים יכול להיות איטי ולהחזיר פחות תוצאות. הפתרונות שהתיעוד מציע הם להעביר את הפרויקט למערכת הקבצים של Linux, או להריץ את קלוד קוד ישירות ב-Windows.

לא רוצים טרמינל בכלל? התיעוד מציע גם את [אפליקציית Claude למחשב](https://code.claude.com/docs/en/desktop-quickstart), שזמינה ל-Windows ומאפשרת לעבוד עם קלוד קוד בממשק גרפי. ההתקנה וההגדרות שלה מוסברות במדריך [הורדת קלוד למחשב](/claude-desktop/).

## Git for Windows: מה הוא משנה בפועל

זו השאלה שהכי מבלבלת משתמשי Windows, כי מדריכים ישנים מציגים אותו כחובה. לפי התיעוד העדכני הוא **אופציונלי, אבל מומלץ**:

- **בלי Git for Windows** קלוד קוד מריץ פקודות דרך כלי PowerShell. הכול עובד.
- **עם Git for Windows** קלוד קוד משתמש ב-Git Bash לכלי ה-Bash, וכלי PowerShell זמין לצידו (בחשבונות claude.ai ו-Console הוא פעיל כברירת מחדל). לפי התיעוד, גם כלי ה-Monitor צריך את Git Bash.

ההמלצה המעשית: התקינו אותו. התיעוד ממליץ עליו ב-Windows הרגיל, וחלק גדול מהסקריפטים והדוגמאות שתפגשו כתובים ל-Bash. מי שעובד ב-WSL לא צריך אותו.

ההתקנה עצמה, לפי [מדריך הטרמינל הרשמי](https://code.claude.com/docs/en/terminal-guide):

1. נכנסים ל-[git-scm.com/downloads/win](https://git-scm.com/downloads/win) ומורידים את המתקין.
2. מריצים אותו ולוחצים Next בכל מסך, כדי לקבל את ברירות המחדל.
3. כשהוא שואל על עורך טקסט, משאירים את ברירת המחדל.
4. במסך "Adjusting your PATH environment" משאירים את האפשרות המומלצת מסומנת.

## התקנת קלוד קוד ב-Windows, צעד אחרי צעד

### שלב 1: פותחים PowerShell

לוחצים `Win + X` ובוחרים **Windows PowerShell** או **Terminal**. אם מחפשים בתפריט התחל, בוחרים `Windows PowerShell` ולא `Windows PowerShell (x86)`.

איך יודעים שאתם ב-PowerShell ולא ב-CMD? בתחילת השורה מופיע `PS C:\Users\YourName>`. ב-CMD השורה מתחילה ב-`C:\Users\YourName>` בלי `PS`. ההבדל חשוב, כי לכל אחד מהם פקודת התקנה אחרת.

### שלב 2: מריצים את פקודת ההתקנה

ב-PowerShell מדביקים (`Ctrl + V` או קליק ימני) ולוחצים Enter:

```powershell
irm https://claude.ai/install.ps1 | iex
```

`irm` מוריד את קובץ ההתקנה ו-`iex` מריץ אותו. הפקודה לא מציגה התקדמות בזמן ההורדה, אז משאירים את החלון פתוח ומחכים. בסיום תופיע ההודעה `Claude Code successfully installed!`.

אם אתם ב-CMD, זו הפקודה המקבילה:

```text
curl -fsSL https://claude.ai/install.cmd -o install.cmd && install.cmd && del install.cmd
```

### שלב 3: פותחים חלון חדש ומפעילים

סוגרים את החלון ופותחים PowerShell חדש. החלון הישן לא מכיר את ה-PATH המעודכן. עכשיו מפעילים:

```powershell
claude
```

בפעם הראשונה ייפתח דפדפן להתחברות עם חשבון Claude. אחרי ההתחברות חוזרים לטרמינל ומתחילים לעבוד.

### דרך חלופית: WinGet

התיעוד מציע גם התקנה דרך מנהל החבילות של Windows:

```powershell
winget install Anthropic.ClaudeCode
```

ההבדל החשוב: התקנה דרך WinGet **לא מתעדכנת לבד כברירת מחדל**. צריך להריץ מדי פעם `winget upgrade Anthropic.ClaudeCode`, או להגדיר את משתנה הסביבה `CLAUDE_CODE_PACKAGE_MANAGER_AUTO_UPDATE` לערך `1`. המתקין המקורי מתעדכן אוטומטית ברקע, ולכן הוא עדיף למי שלא רוצה לחשוב על זה.

### ואם בחרתם ב-WSL

פותחים את הפצת ה-Linux שלכם ב-WSL ומריצים בתוכה את פקודת ההתקנה של Linux. את `claude` מתקינים ומפעילים מתוך הטרמינל של WSL, לא מ-PowerShell ולא מ-CMD:

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

## בדיקה שההתקנה עובדת

שתי פקודות, בחלון PowerShell חדש. הראשונה בודקת שהתוכנה נמצאת ושה-PATH תקין:

```powershell
claude --version
```

התקנה תקינה מחזירה מספר גרסה, למשל `2.1.211 (Claude Code)`. המספר אצלכם יהיה שונה, וזה בסדר.

השנייה היא בדיקה מקיפה יותר:

```powershell
claude doctor
```

לפי התיעוד, `claude doctor` מדפיס אבחון של ההתקנה וההגדרות בלי לפתוח שיחה: תקינות ההתקנה, שגיאות בקובצי הגדרות ואזהרות עם הצעות לתיקון. הוא מציג גם את תוצאת ניסיון העדכון האוטומטי האחרון. אם קלוד קוד כבר פתוח, כותבים בתוכו `/doctor`, שבודק גם תוספים ושימוש בהקשר, ומציע תיקונים שאפשר להחיל אחרי אישור.

## תקלות נפוצות ב-Windows ואיך פותרים אותן

כל הפתרונות בטבלה לקוחים מ[עמוד פתרון תקלות ההתקנה הרשמי](https://code.claude.com/docs/en/troubleshoot-install). הפקודות המלאות מופיעות מתחת לטבלה.

| מה מופיע | מה זה אומר | מה עושים |
|---|---|---|
| `'irm' is not recognized` | אתם ב-CMD ולא ב-PowerShell | פותחים PowerShell, או מריצים את פקודת ה-CMD |
| `The token '&&' is not a valid statement separator` | הדבקתם את פקודת ה-CMD בתוך PowerShell | מריצים את פקודת ה-PowerShell |
| `A parameter cannot be found that matches parameter name 'fsSL'` | הרצתם את פקודת ה-Mac/Linux ב-PowerShell | מריצים את פקודת ה-PowerShell |
| הפקודה מדפיסה טקסט של סקריפט ושום דבר לא מותקן | הרצתם רק את החצי הראשון של הפקודה | מריצים את הפקודה המלאה, כולל `iex` |
| `'claude' is not recognized` אחרי ההתקנה | התיקייה `%USERPROFILE%\.local\bin` לא ב-PATH | מוסיפים אותה (פקודה 1) ופותחים חלון חדש |
| `'claude' is not recognized` מיד אחרי עדכון | העדכון נכשל באמצע ו-`claude.exe` חסר | משחזרים מהגיבוי (פקודה 2) |
| `Claude Code does not support 32-bit Windows` | פתחתם את `Windows PowerShell (x86)` | פותחים `Windows PowerShell` בלי x86 ומתקינים שוב |
| `Could not create SSL/TLS secure channel` | החיבור המאובטח נכשל, לרוב ב-Windows PowerShell 5.1 | מפעילים TLS 1.2 ומריצים שוב (פקודה 3) |
| `The process cannot access the file ... being used by another process` | התקנה קודמת עדיין רצה, או שאנטי-וירוס סורק את הקובץ | סוגרים חלונות התקנה אחרים, מוחקים את תיקיית ההורדות ומתקינים שוב (פקודה 4) |
| `requires either Git for Windows (for bash) or PowerShell` | קלוד קוד לא מצא אף מעטפת | מוודאים ש-PowerShell ב-PATH, או מתקינים Git for Windows עם Add to PATH |
| `claude` פותח את אפליקציית Claude במקום הטרמינל | גרסה ישנה של אפליקציית Claude למחשב תופסת את הפקודה | מעדכנים את אפליקציית Claude לגרסה האחרונה |
| טרמינל בתוך VS Code לא מכיר את `claude` | העורך קרא את ה-PATH לפני ההתקנה | סוגרים את העורך לגמרי ופותחים מחדש |

**פקודה 1: הוספת קלוד קוד ל-PATH.** קודם בודקים שהקובץ קיים (`True` אומר שכן):

```powershell
Test-Path "$env:USERPROFILE\.local\bin\claude.exe"
```

ואז מוסיפים את התיקייה ל-PATH של המשתמש, סוגרים את החלון ופותחים חדש:

```powershell
$currentPath = [Environment]::GetEnvironmentVariable('PATH', 'User')
[Environment]::SetEnvironmentVariable('PATH', "$currentPath;$env:USERPROFILE\.local\bin", 'User')
```

**פקודה 2: שחזור `claude.exe` אחרי עדכון שנכשל.** בעדכון, קלוד קוד שומר את הגרסה הקודמת בשם שמתחיל ב-`claude.exe.old.`. הפקודה מחזירה את הגיבוי האחרון לשם המקורי:

```powershell
Get-ChildItem "$env:USERPROFILE\.local\bin\claude.exe.old.*" | Sort-Object Name | Select-Object -Last 1 | Rename-Item -NewName claude.exe
```

אם אין קובץ גיבוי, פשוט מריצים שוב את פקודת ההתקנה.

**פקודה 3: הפעלת TLS 1.2 ב-Windows PowerShell 5.1:**

```powershell
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
irm https://claude.ai/install.ps1 | iex
```

**פקודה 4: ניקוי תיקיית ההורדות והתקנה מחדש:**

```powershell
Remove-Item -Recurse -Force "$env:USERPROFILE\.claude\downloads"
irm https://claude.ai/install.ps1 | iex
```

**ואם Git מותקן אבל קלוד קוד לא מוצא אותו:** מוצאים איפה הוא מותקן עם `where.exe git`, ומגדירים את הנתיב לקובץ `bin\bash.exe` באותה התקנה בקובץ `settings.json` של קלוד קוד (בתיקייה `%USERPROFILE%\.claude`). זו הדוגמה מהתיעוד:

```text
{
  "env": {
    "CLAUDE_CODE_GIT_BASH_PATH": "C:\\Program Files\\Git\\bin\\bash.exe"
  }
}
```

**שגיאת `running scripts is disabled on this system`?** לפי התיעוד היא מופיעה רק בהתקנה דרך npm, ולא משפיעה על פקודת ההתקנה של PowerShell. הפתרון הפשוט: להתקין עם המתקין המקורי במקום npm.

## משימה ראשונה: סיכום קובץ הזמנות ב-Windows

ההתקנה עובדת. עכשיו משימה קצרה שמראה אם הכול באמת מחובר: קריאת קבצים, הרצת פקודות ויצירת קובץ חדש. צריך קובץ CSV של הזמנות, מאמזון, משופיפיי או מכל מערכת אחרת.

**הכנה ב-PowerShell.** יוצרים תיקייה חדשה על שולחן העבודה. שם תיקייה באנגלית חוסך בלבול בהקלדה בטרמינל:

```powershell
$d = [Environment]::GetFolderPath('Desktop'); mkdir "$d\claude-test"
```

הפקודה מוצאת את שולחן העבודה האמיתי שלכם, גם כשהוא מסונכרן ל-OneDrive.

מעתיקים לתיקייה עותק של קובץ ה-CSV דרך סייר הקבצים, כרגיל. אחר כך נכנסים אליה ומפעילים את קלוד קוד:

```powershell
cd "$([Environment]::GetFolderPath('Desktop'))\claude-test"
claude
```

**לפני הבקשה הראשונה: מצב הרשאות.** לפי [עמוד מצבי ההרשאות](https://code.claude.com/docs/en/permission-modes), בגרסאות העדכניות סשן חדש בטרמינל מתחיל לרוב במצב auto: מודל נוסף בודק את הפעולות במקומכם, וקלוד לא עוצר לשאול על כל פעולה. בשורת המצב למטה יופיע `⏵⏵ auto mode on`. בתרגיל ראשון עדיף לראות כל פעולה בעיניים: לוחצים `Shift+Tab` פעם אחת, ובשורת המצב יופיע `⏸ manual mode on`. במצב הזה קלוד עוצר ושואל לפני רוב הפעולות שעורכות קבצים, מריצות פקודות או ניגשות לרשת.

**בקשה ראשונה: בדיקת הבנה, בלי שינויים.**

```text
תקרא את קובץ ה-CSV בתיקייה. תגיד לי אילו עמודות יש בו, מאיזה תאריך עד איזה תאריך הוא, וכמה שורות יש. אל תשנה שום דבר.
```

קלוד יקרא את הקובץ בעצמו ויענה. אם הוא טועה בשם של עמודה, זה הזמן לתקן אותו.

**בקשה שנייה: יצירת קובץ סיכום.**

```text
תיצור קובץ חדש בשם summary.csv: שורה לכל מוצר, עם כמות יחידות וסך הכנסות, ממוין מהגבוה לנמוך. אל תשנה את הקובץ המקורי. בסוף תראה לי את סך ההכנסות בקובץ המקורי ואת סך ההכנסות ב-summary.csv, כדי שאוודא שהם זהים.
```

מה יקרה: במצב manual קלוד יבקש אישור לפני שהוא מריץ פקודה או יוצר קובץ. בלי Git for Windows הפקודות ירוצו ב-PowerShell, ועם Git for Windows הוא יכול להשתמש גם ב-Bash. קוראים כל בקשת אישור לפני שמאשרים.

**איך בודקים את התוצאה:** פותחים את `summary.csv` באקסל, ומוודאים ששני הסכומים שקלוד הציג זהים. אם יש פער, שואלים אותו מאיפה הוא מגיע. בדרך כלל זו שורת סיכום או החזרים בקובץ המקורי. אם הכול תקין, ההתקנה מוכנה לעבודה אמיתית. להמשך, כולל קובץ CLAUDE.md, מצבי הרשאות וביטול שינויים, עברו ל[מדריך המרכזי](/claude-code/).

## מגבלות שכדאי להכיר ב-Windows

- **אין sandboxing ב-Windows הרגיל.** הרצת פקודות בסביבה מבודדת נתמכת רק ב-WSL 2. ב-Windows הרגיל ההגנה היא מצב ההרשאות שבחרתם: במצב manual קלוד עוצר ושואל לפני רוב הפעולות שעורכות קבצים, מריצות פקודות או ניגשות לרשת, ולכן חשוב לקרוא כל פקודה לפני שמאשרים.
- **כלי PowerShell עדיין בתצוגה מקדימה (preview).** לפי התיעוד, בשלב הזה הוא לא טוען פרופילים של PowerShell. כלומר, קיצורים והגדרות שהוספתם לפרופיל לא יהיו זמינים לקלוד.
- **WinGet לא מתעדכן לבד כברירת מחדל.** מי שהתקין דרכו צריך לעדכן ידנית, או לעבור למתקין המקורי.
- **WSL על קבצי Windows איטי יותר.** פרויקט שנמצא בנתיב `/mnt/c/` עלול להחזיר פחות תוצאות חיפוש. אם הקבצים שלכם על Windows, עדיף להריץ את קלוד קוד ב-Windows.
- **תצוגת עברית בטרמינל.** קלוד קוד מבין עברית היטב, אבל בטרמינל שורה שמערבבת עברית ואנגלית מוצגת לפעמים בסדר הפוך. אם זה מפריע, אפליקציית Claude למחשב היא חלופה נוחה. הרחבה על כך במדריך המרכזי.

## מקורות רשמיים

- [התקנה ודרישות מערכת](https://code.claude.com/docs/en/setup)
- [פתרון תקלות התקנה והתחברות](https://code.claude.com/docs/en/troubleshoot-install)
- [מדריך טרמינל למתחילים, כולל Windows](https://code.claude.com/docs/en/terminal-guide)
- [פתרון תקלות כללי, כולל WSL](https://code.claude.com/docs/en/troubleshooting)
- [כלי PowerShell ומגבלותיו](https://code.claude.com/docs/en/tools-reference#powershell-tool)
- [מדריך התחלה מהירה](https://code.claude.com/docs/en/quickstart)
- [מצבי הרשאות](https://code.claude.com/docs/en/permission-modes)

רוצים ללמוד עוד? כל [המדריכים באתר](/guides/) נכתבים באותה שיטה.
