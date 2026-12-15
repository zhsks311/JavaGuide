---
title: 자주 나오는 문자열 알고리즘 문제 몇 가지
description: 문자열 빈출 알고리즘과 문제 유형을 정리하고, KMP/BM 원리와 슬라이딩 윈도우 등의 기법을 중점적으로 설명해 효율적인 매칭과 구현을 이해하도록 돕습니다.
category: 컴퓨터 기초
tag:
  - 알고리즘
head:
  - - meta
    - name: keywords
      content: 문자열 알고리즘,KMP,BM,슬라이딩 윈도우,부분 문자열,매칭,복잡도
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/algorithms/string-algorithm-problems.md

> 작성자: wwwxmu
>
> 원문 주소: <https://www.weiweiblog.cn/13string/>

## 1. KMP 알고리즘

문자열 문제를 이야기할 때 빼놓을 수 없는 것이 KMP 알고리즘입니다. 문자열 검색 문제를 해결하는 알고리즘으로, 문자열(S)에서 부분 문자열(W)이 나타나는 위치를 찾을 수 있습니다. KMP 알고리즘은 문자 매칭의 시간 복잡도를 O(m+n)으로 줄이고, 공간 복잡도도 O(m)뿐입니다. "브루트 포스" 방식은 메인 문자열을 반복해서 되돌아가며 비교하기 때문에 효율이 떨어지지만, KMP 알고리즘은 이미 부분적으로 일치한 정보를 활용해 메인 문자열의 포인터는 되돌리지 않고 패턴 문자열의 포인터만 수정하여 패턴 문자열을 가능한 한 유효한 위치로 이동시킬 수 있습니다.

구체적인 알고리즘 세부 내용은 다음을 참고하세요.

- [처음부터 끝까지 KMP 완전 정복(중국어 글):](https://blog.csdn.net/v_july_v/article/details/7041827)
- [KMP 알고리즘을 더 잘 이해하고 익히려면?(중국어 글)](https://www.zhihu.com/question/21923021)
- [KMP 알고리즘 상세 해설(중국어 글)](https://blog.sengxian.com/algorithms/kmp)
- [그림으로 보는 KMP 알고리즘(중국어 글)](http://blog.jobbole.com/76611/)
- [왕(Wang)도 이해하는 KMP 문자열 매칭 알고리즘 [이중 언어 자막](중국어 영상)](https://www.bilibili.com/video/av3246487/?from=search&seid=17173603269940723925)
- [KMP 문자열 매칭 알고리즘 1(중국어 영상)](https://www.bilibili.com/video/av11866460?from=search&seid=12730654434238709250)

**그 밖에 BM 알고리즘도 알아 둡시다!**

> BM 알고리즘도 정확한 문자열 매칭 알고리즘의 하나로, 오른쪽에서 왼쪽으로 비교하는 방식을 쓰며 나쁜 문자 규칙과 좋은 접미사 규칙이라는 두 가지 휴리스틱 규칙을 함께 적용해 오른쪽으로 건너뛸 거리를 결정합니다. 기본 아이디어는 오른쪽에서 왼쪽으로 문자를 매칭하다가 일치하지 않는 문자를 만나면 나쁜 문자 표와 좋은 접미사 표에서 가장 큰 오른쪽 이동 값을 찾아 패턴 문자열을 오른쪽으로 이동시킨 뒤 매칭을 이어 가는 것입니다.
> 《문자열 매칭의 KMP 알고리즘》(중국어 글): <http://www.ruanyifeng.com/blog/2013/05/Knuth%E2%80%93Morris%E2%80%93Pratt_algorithm.html>

## 2. 공백 치환하기

> 검지 Offer: 문자열의 각 공백을 "%20"으로 바꾸는 함수를 구현하세요. 예를 들어 문자열이 We Are Happy.이면 치환 후 문자열은 We%20Are%20Happy가 됩니다.

여기서는 두 가지 방법을 제시합니다. ① 일반적인 방법 ② API를 이용하는 방법.

```java
//https://www.weiweiblog.cn/replacespace/
public class Solution {

  /**
   * 첫 번째 방법: 일반적인 방법. String.charAt(i)와 String.valueOf(char).equals(" "
   * )를 이용해 문자열을 순회하며 요소가 공백인지 판단합니다. 공백이면 "%20"으로 치환하고, 아니면 치환하지 않습니다
   */
  public static String replaceSpace(StringBuffer str) {

    int length = str.length();
    // System.out.println("length=" + length);
    StringBuffer result = new StringBuffer();
    for (int i = 0; i < length; i++) {
      char b = str.charAt(i);
      if (String.valueOf(b).equals(" ")) {
        result.append("%20");
      } else {
        result.append(b);
      }
    }
    return result.toString();

  }

  /**
   * 두 번째 방법: API를 이용해 모든 공백을 치환합니다. 한 줄 코드로 해결됩니다
   */
  public static String replaceSpace2(StringBuffer str) {

    return str.toString().replace(" ", "%20");
  }
}

```

고정된 문자(예: 공백)를 치환하는 경우에는 두 번째 방법처럼 `replace` 메서드로 치환하는 편이 사실 성능이 더 좋습니다!

```java
str.toString().replace(" ","%20");
```

## 3. 가장 긴 공통 접두사

> Leetcode: 문자열 배열에서 가장 긴 공통 접두사를 찾는 함수를 작성하세요. 공통 접두사가 없다면 빈 문자열 ""을 반환합니다.

예시 1:

```plain
입력: ["flower","flow","flight"]
출력: "fl"
```

예시 2:

```plain
입력: ["dog","racecar","car"]
출력: ""
설명: 입력에 공통 접두사가 없습니다.
```

아이디어는 간단합니다! 먼저 `Arrays.sort(strs)`로 배열을 정렬한 뒤, 배열의 첫 번째 요소와 마지막 요소의 문자를 앞에서부터 비교하면 됩니다!

```java
public class Main {
 public static String replaceSpace(String[] strs) {

  // 검사 값이 유효하지 않으면 빈 문자열을 반환
  if (!checkStrs(strs)) {
   return "";
  }
  // 배열 길이
  int len = strs.length;
  // 결과를 저장하기 위한 변수
  StringBuilder res = new StringBuilder();
  // 문자열 배열의 요소를 오름차순으로 정렬(숫자가 포함되어 있으면 숫자가 앞에 옴)
  Arrays.sort(strs);
  int m = strs[0].length();
  int n = strs[len - 1].length();
  int num = Math.min(m, n);
  for (int i = 0; i < num; i++) {
   if (strs[0].charAt(i) == strs[len - 1].charAt(i)) {
    res.append(strs[0].charAt(i));
   } else
    break;

  }
  return res.toString();

 }

 private static boolean checkStrs(String[] strs) {
  boolean flag = false;
  if (strs != null) {
   // strs를 순회하며 요소 값을 검사
   for (int i = 0; i < strs.length; i++) {
    if (strs[i] != null && strs[i].length() != 0) {
     flag = true;
    } else {
     flag = false;
     break;
    }
   }
  }
  return flag;
 }

 // 테스트
 public static void main(String[] args) {
  String[] strs = { "customer", "car", "cat" };
  // String[] strs = { "customer", "car", null };//빈 문자열
  // String[] strs = {};//빈 문자열
  // String[] strs = null;//빈 문자열
  System.out.println(Main.replaceSpace(strs));// c
 }
}

```

## 4. 회문 문자열

### 4.1. 가장 긴 회문 문자열

> LeetCode: 대문자와 소문자로 이루어진 문자열이 주어졌을 때, 이 문자들로 만들 수 있는 가장 긴 회문 문자열을 찾으세요. 구성 과정에서 대소문자를 구분해야 합니다. 예를 들어 `"Aa"`는 회문 문자열로 볼 수 없습니다. 참고: 문자열의 길이는 1010을 넘지 않는다고 가정합니다.
>
> 회문 문자열: "회문 문자열"은 앞에서 읽어도 뒤에서 읽어도 같은 문자열입니다. 예를 들어 "level"이나 "noon" 등이 회문 문자열입니다. ——바이두 백과(중국어 글) 주소: <https://baike.baidu.com/item/%E5%9B%9E%E6%96%87%E4%B8%B2/1274921?fr=aladdin>

예시 1:

```plain
입력:
"abccccdd"

출력:
7

설명:
만들 수 있는 가장 긴 회문 문자열은 "dccaccd"이며, 길이는 7입니다.
```

회문 문자열이 무엇인지는 앞에서 이미 알아보았습니다. 이제 회문 문자열을 구성할 수 있는 두 가지 경우를 생각해 봅시다.

- 문자의 등장 횟수가 짝수인 조합
- **문자의 등장 횟수가 짝수인 조합 + 홀수 번 등장하는 문자 중 가장 많이 등장하는 단일 문자**(**[issue665](https://github.com/Snailclimb/JavaGuide/issues/665)** 참고)

문자의 등장 횟수를 세면 됩니다. 짝수 개여야 회문을 구성할 수 있습니다. "abcba"처럼 가운데에 문자 하나가 혼자 나타나는 것은 허용되므로, 마지막에 짝을 이루지 못한 문자가 남아 있으면 전체 길이에 1을 더할 수 있습니다. 먼저 문자열을 문자 배열로 바꿉니다. 그런 다음 이 배열을 순회하면서 해당 문자가 hashset에 있는지 확인하고, 없으면 추가하고, 있으면 count++를 한 뒤 그 문자를 제거합니다! 이렇게 하면 짝수 번 등장하는 문자의 쌍 개수를 구할 수 있습니다.

```java
//https://leetcode-cn.com/problems/longest-palindrome/description/
class Solution {
  public  int longestPalindrome(String s) {
    if (s.length() == 0)
      return 0;
    // 문자를 저장하기 위한 용도
    HashSet<Character> hashset = new HashSet<Character>();
    char[] chars = s.toCharArray();
    int count = 0;
    for (int i = 0; i < chars.length; i++) {
      if (!hashset.contains(chars[i])) {// hashset에 해당 문자가 없으면 저장
        hashset.add(chars[i]);
      } else {// 있으면 count++를 하고(짝을 이루는 문자를 하나 찾았다는 뜻), 그 문자를 제거
        hashset.remove(chars[i]);
        count++;
      }
    }
    return hashset.isEmpty() ? count * 2 : count * 2 + 1;
  }
}
```

### 4.2. 유효한 회문 문자열

> LeetCode: 문자열이 주어졌을 때, 이 문자열이 회문 문자열인지 검증하세요. 영문자와 숫자만 고려하며, 영문자의 대소문자는 무시해도 됩니다. 설명: 이 문제에서는 빈 문자열을 유효한 회문 문자열로 정의합니다.

예시 1:

```plain
입력: "A man, a plan, a canal: Panama"
출력: true
```

예시 2:

```plain
입력: "race a car"
출력: false
```

```java
//https://leetcode-cn.com/problems/valid-palindrome/description/
class Solution {
  public  boolean isPalindrome(String s) {
    if (s.length() == 0)
      return true;
    int l = 0, r = s.length() - 1;
    while (l < r) {
      // 앞과 뒤에서 가운데를 향해 순회
      if (!Character.isLetterOrDigit(s.charAt(l))) {// 문자가 영문자나 숫자가 아닌 경우
        l++;
      } else if (!Character.isLetterOrDigit(s.charAt(r))) {// 문자가 영문자나 숫자가 아닌 경우
        r--;
      } else {
        // 두 문자가 같은지 판단
        if (Character.toLowerCase(s.charAt(l)) != Character.toLowerCase(s.charAt(r)))
          return false;
        l++;
        r--;
      }
    }
    return true;
  }
}
```

### 4.3. 가장 긴 회문 부분 문자열

> LeetCode: 가장 긴 회문 부분 문자열 문자열 s가 주어졌을 때, s에서 가장 긴 회문 부분 문자열을 찾으세요. s의 최대 길이는 1000이라고 가정해도 됩니다.

예시 1:

```plain
입력: "babad"
출력: "bab"
참고: "aba"도 유효한 답입니다.
```

예시 2:

```plain
입력: "cbbd"
출력: "bb"
```

어떤 요소를 중심으로 삼아, 짝수 길이 회문의 최대 길이와 홀수 길이 회문의 최대 길이를 각각 계산합니다.

```java
//https://leetcode-cn.com/problems/longest-palindromic-substring/description/
class Solution {
  private int index, len;

  public String longestPalindrome(String s) {
    if (s.length() < 2)
      return s;
    for (int i = 0; i < s.length() - 1; i++) {
      PalindromeHelper(s, i, i);
      PalindromeHelper(s, i, i + 1);
    }
    return s.substring(index, index + len);
  }

  public void PalindromeHelper(String s, int l, int r) {
    while (l >= 0 && r < s.length() && s.charAt(l) == s.charAt(r)) {
      l--;
      r++;
    }
    if (len < r - l - 1) {
      index = l + 1;
      len = r - l - 1;
    }
  }
}
```

### 4.4. 가장 긴 회문 부분 수열

> LeetCode: 가장 긴 회문 부분 수열
> 문자열 s가 주어졌을 때, 그 안에서 가장 긴 회문 부분 수열을 찾으세요. s의 최대 길이는 1000이라고 가정해도 됩니다.
> **가장 긴 회문 부분 수열과 앞 문제의 가장 긴 회문 부분 문자열의 차이는, 부분 문자열은 문자열 안에서 연속된 한 구간이고, 부분 수열은 문자열에서 상대적인 위치를 유지한 문자들의 수열이라는 점입니다. 예를 들어 "bbbb"는 문자열 "bbbab"의 부분 수열일 수는 있지만 부분 문자열은 아닙니다.**

문자열 s가 주어졌을 때, 그 안에서 가장 긴 회문 부분 수열을 찾으세요. s의 최대 길이는 1000이라고 가정해도 됩니다.

예시 1:

```plain
입력:
"bbbab"
출력:
4
```

가능한 가장 긴 회문 부분 수열 중 하나는 "bbbb"입니다.

예시 2:

```plain
입력:
"cbbd"
출력:
2
```

가능한 가장 긴 회문 부분 수열 중 하나는 "bb"입니다.

**동적 계획법:** `dp[i][j] = dp[i+1][j-1] + 2 if s.charAt(i) == s.charAt(j) otherwise, dp[i][j] = Math.max(dp[i+1][j], dp[i][j-1])`

```java
class Solution {
    public int longestPalindromeSubseq(String s) {
        int len = s.length();
        int [][] dp = new int[len][len];
        for(int i = len - 1; i>=0; i--){
            dp[i][i] = 1;
            for(int j = i+1; j < len; j++){
                if(s.charAt(i) == s.charAt(j))
                    dp[i][j] = dp[i+1][j-1] + 2;
                else
                    dp[i][j] = Math.max(dp[i+1][j], dp[i][j-1]);
            }
        }
        return dp[0][len-1];
    }
}
```

## 5. 괄호 매칭 깊이

> 아이치이 2018 가을 채용 Java:
> 유효한 괄호 매칭 수열은 다음과 같이 정의됩니다.
>
> 1. 빈 문자열 ""은 유효한 괄호 매칭 수열입니다
> 2. "X"와 "Y"가 모두 유효한 괄호 매칭 수열이면 "XY"도 유효한 괄호 매칭 수열입니다
> 3. "X"가 유효한 괄호 매칭 수열이면 "(X)"도 유효한 괄호 매칭 수열입니다
> 4. 유효한 괄호 수열은 모두 위의 규칙으로 만들어 낼 수 있습니다.
>
> 예를 들어 ""，"()"，"()()"，"((()))"는 모두 유효한 괄호 수열입니다.
> 유효한 괄호 수열의 깊이는 다음과 같이 정의합니다.
>
> 1. 빈 문자열 ""의 깊이는 0입니다
> 2. 문자열 "X"의 깊이가 x이고 문자열 "Y"의 깊이가 y이면, 문자열 "XY"의 깊이는 max(x, y)입니다
> 3. "X"의 깊이가 x이면 문자열 "(X)"의 깊이는 x+1입니다
>
> 예를 들어 "()()()"의 깊이는 1이고 "((()))"의 깊이는 3입니다. 뉴뉴에게 유효한 괄호 수열이 주어졌을 때, 그 깊이를 계산하세요.

```plain
입력 설명:
입력은 유효한 괄호 수열 s 하나로 이루어지며, s의 길이 length(2 ≤ length ≤ 50)이고 수열에는 '('와 ')'만 포함됩니다.

출력 설명:
이 수열의 깊이인 양의 정수 하나를 출력합니다.
```

예시:

```plain
입력:
(())
출력:
2
```

코드는 다음과 같습니다.

```java
import java.util.Scanner;

/**
 * https://www.nowcoder.com/test/8246651/summary
 *
 * @author Snailclimb
 * @date 2018년 9월 6일
 * @Description: 주어진 유효한 괄호 수열의 깊이 구하기
 */
public class Main {
  public static void main(String[] args) {
    Scanner sc = new Scanner(System.in);
    String s = sc.nextLine();
    int cnt = 0, max = 0, i;
    for (i = 0; i < s.length(); ++i) {
      if (s.charAt(i) == '(')
        cnt++;
      else
        cnt--;
      max = Math.max(max, cnt);
    }
    sc.close();
    System.out.println(max);
  }
}

```

## 6. 문자열을 정수로 변환하기

> 검지 Offer: 문자열을 정수로 변환하세요(`Integer.valueOf(string)`의 기능을 구현하되, string이 숫자 조건에 맞지 않으면 0을 반환). 문자열을 정수로 변환하는 라이브러리 함수는 사용할 수 없습니다. 값이 0이거나 문자열이 유효한 숫자가 아니면 0을 반환합니다.

```java
//https://www.weiweiblog.cn/strtoint/
public class Main {

  public static int StrToInt(String str) {
    if (str.length() == 0)
      return 0;
    char[] chars = str.toCharArray();
    // 부호 비트가 있는지 판단
    int flag = 0;
    if (chars[0] == '+')
      flag = 1;
    else if (chars[0] == '-')
      flag = 2;
    int start = flag > 0 ? 1 : 0;
    int res = 0;// 결과를 저장
    for (int i = start; i < chars.length; i++) {
      if (Character.isDigit(chars[i])) {// Character.isDigit(char) 메서드로 숫자인지 판단하며, 숫자면 True, 아니면 False를 반환
        int temp = chars[i] - '0';
        res = res * 10 + temp;
      } else {
        return 0;
      }
    }
   return flag != 2 ? res : -res;

  }

  public static void main(String[] args) {
    String s = "-12312312";
    System.out.println("라이브러리 함수를 사용한 변환: " + Integer.valueOf(s));
    int res = Main.StrToInt(s);
    System.out.println("직접 작성한 메서드를 사용한 변환: " + res);

  }

}

```

## 면접 복습 핵심

문자열 문제는 복잡해 보이지만 실제로 자주 쓰는 템플릿은 많지 않습니다. 해시 카운팅, 투 포인터, 슬라이딩 윈도우, KMP, 회문, 스택 시뮬레이션입니다.

| 유형            | 자주 쓰는 방법             | 대표 문제                                       |
| --------------- | -------------------------- | ----------------------------------------------- |
| 문자 카운팅     | 배열 또는 해시 테이블      | 유효한 애너그램, 애너그램 그룹화                |
| 부분 문자열 문제 | 슬라이딩 윈도우           | 중복 없는 가장 긴 부분 문자열, 최소 윈도우 부분 문자열 |
| 회문 문제       | 투 포인터, 중심 확장, DP   | 유효한 회문 문자열, 가장 긴 회문 부분 문자열    |
| 문자열 매칭     | KMP, 해시                  | `strStr()` 구현                                 |
| 괄호와 인코딩   | 스택                       | 유효한 괄호, 문자열 디코딩                      |
| 숫자 변환       | 시뮬레이션                 | 문자열을 정수로 변환                            |

문자열 문제를 풀 때는 먼저 3가지를 스스로 물어볼 수 있습니다.

1. 문제가 다루는 것이 부분 문자열인가, 부분 수열인가? 부분 문자열은 연속이고, 부분 수열은 연속일 필요가 없습니다.
2. 문자 집합의 범위는 얼마나 큰가? 소문자만 있다면 배열 카운팅이 해시 테이블보다 더 직접적입니다.
3. 오버플로, 빈 문자열, 공백, 부호 비트 같은 경계 조건을 처리해야 하는가?

실수하기 쉬운 부분은 다음과 같습니다.

- Java의 `String`은 불변이므로, 자주 이어 붙일 때는 `StringBuilder` 사용을 권장합니다.
- `char`로 Unicode 문자를 처리하기에는 부족할 수 있지만, 일반적인 알고리즘 문제는 대부분 ASCII나 소문자만 다룹니다.
- 회문 부분 문자열과 회문 부분 수열은 서로 다른 유형의 문제입니다. 전자는 보통 중심 확장을, 후자는 보통 DP를 사용합니다.
- KMP는 면접에서 보통 `next` 배열의 수작업 계산 과정을 처음부터 유도하라고 요구하지는 않지만, 이미 매칭된 접두사를 건너뛰어 중복 매칭을 피하는 역할이라는 점은 이해해야 합니다.
