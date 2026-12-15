---
title: 트리 구조 상세 설명(이진 트리, AVL, B/B+ 트리)
description: 트리와 이진 트리의 핵심 개념과 순회 방법을 체계적으로 설명하고, 높이/깊이 등의 지표를 함께 다뤄 자료구조 기초와 알고리즘적 사고를 다집니다.
category: 컴퓨터 기초
tag:
  - 자료구조
head:
  - - meta
    - name: keywords
      content: 트리,이진 트리,이진 탐색 트리,균형 트리,순회,전위,중위,후위,레벨 순서,높이,깊이
---

> 이 문서는 [JavaGuide](https://github.com/Snailclimb/JavaGuide)(Apache-2.0)의 비공식 한국어 번역입니다. 원문 커밋: 2396368. LLM 번역, 미검수.
> 원문: https://github.com/Snailclimb/JavaGuide/blob/2396368b87f709950cac95fe9eea75afa9230515/docs/cs-basics/data-structure/tree.md

트리는 현실 세계의 나무와 비슷한 자료구조(뒤집어 놓은 나무)입니다. 비어 있지 않은 트리에는 루트 노드가 하나만 존재합니다.

트리는 다음과 같은 특징을 가집니다.

1. 트리의 임의의 두 노드 사이에는 연결하는 경로가 단 하나만 존재합니다.
2. 트리에 n개의 노드가 있다면 간선은 반드시 정확히 n-1개입니다.
3. 트리에는 사이클이 없습니다.

아래 그림은 하나의 트리이며, 이진 트리이기도 합니다.

![이진 트리](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/%E4%BA%8C%E5%8F%89%E6%A0%91-2.png)

위 그림을 바탕으로 트리에서 자주 쓰이는 개념을 설명하면 다음과 같습니다.

- **노드**: 트리의 각 요소를 통틀어 노드라고 부릅니다.
- **루트 노드**: 최상위 노드, 즉 부모 노드가 없는 노드입니다. 위 그림에서 A 노드가 루트 노드입니다.
- **부모 노드**: 어떤 노드가 자식 노드를 가지고 있다면, 그 노드를 자식 노드의 부모 노드라고 합니다. 위 그림에서 B 노드는 D 노드, E 노드의 부모 노드입니다.
- **자식 노드**: 어떤 노드가 가진 서브트리의 루트 노드를 그 노드의 자식 노드라고 합니다. 위 그림에서 D 노드, E 노드는 B 노드의 자식 노드입니다.
- **형제 노드**: 같은 부모 노드를 가진 노드끼리 서로 형제 노드라고 합니다. 위 그림에서 D 노드와 E 노드의 공통 부모는 B 노드이므로 D와 E는 형제 노드입니다.
- **리프 노드**: 자식 노드가 없는 노드입니다. 위 그림에서 D, F, H, I가 모두 리프 노드입니다.
- **노드의 높이**: 해당 노드에서 리프 노드까지의 가장 긴 경로에 포함된 간선 수입니다.
- **노드의 깊이**: 루트 노드에서 해당 노드까지의 경로에 포함된 간선 수입니다.
- **노드의 레벨(층 수)**: 노드의 깊이 + 1입니다.
- **트리의 높이**: 루트 노드의 높이입니다.

> 트리의 깊이와 높이의 정의는 stackoverflow의 이 질문을 참고하세요. [What is the difference between tree depth and height?](https://stackoverflow.com/questions/2603692/what-is-the-difference-between-tree-depth-and-height)

## 이진 트리의 분류

**이진 트리**(Binary tree)는 각 노드가 최대 두 개의 분기만 가지는(즉 차수가 2보다 큰 노드가 없는) 트리 구조입니다.

**이진 트리**의 분기는 보통 "**왼쪽 서브트리**" 또는 "**오른쪽 서브트리**"라고 부릅니다. 그리고 **이진 트리**의 분기에는 좌우 순서가 있어서 마음대로 바꿀 수 없습니다.

**이진 트리**의 i번째 층에는 최대 `2^(i-1)`개의 노드가 있을 수 있습니다. 이 글의 "루트 노드의 깊이는 0"이라는 정의에 따르면, 깊이가 k인 이진 트리는 최대 `2^(k+1)-1`개의 노드(포화 이진 트리인 경우)를, 최소 `k+1`개의 노드(하나의 체인으로 퇴화한 경우)를 가집니다. 노드 깊이의 정의는 중국 내 자료마다 관례가 다른데, 이 글은 위키백과의 [노드 깊이 정의](<https://zh.wikipedia.org/wiki/%E6%A0%91_(%E6%95%B0%E6%8D%AE%E7%BB%93%E6%9E%84)#/%E6%9C%AF%E8%AF%AD>)를 따릅니다.

![위키백과의 노드 깊이 정의](https://oss.javaguide.cn/github/javaguide/image-20220119112736158.png)

### 포화 이진 트리

이진 트리에서 모든 층의 노드 수가 최댓값에 도달해 있으면 그 이진 트리는 **포화 이진 트리**(만 이진 트리)입니다. 즉, 이진 트리의 층 수가 K이고 노드의 총 개수가 `2^k -1`이면 **포화 이진 트리**입니다. 아래 그림과 같습니다.

![포화 이진 트리](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/full-binary-tree.png)

### 완전 이진 트리

마지막 층을 제외한 나머지 층이 모두 가득 차 있고, 마지막 층은 가득 차 있거나 오른쪽에서 연속된 몇 개의 노드만 비어 있는 이진 트리를 **완전 이진 트리**라고 합니다.

루트 노드에서부터 트리가 확장된다고 상상하면 됩니다. 왼쪽 자식 노드를 먼저 확장해야 오른쪽 자식 노드를 확장할 수 있고, 한 층을 다 확장해야 다음 층으로 넘어갈 수 있습니다. 아래 그림과 같습니다.

![완전 이진 트리](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/complete-binary-tree.png)

완전 이진 트리에는 좋은 성질이 하나 있습니다. **부모 노드와 자식 노드의 번호 사이에 대응 관계가 있다**는 것입니다.

눈치 빠른 분들은 이미 발견했겠지만, 루트 노드의 번호를 1로 하면 부모 노드의 번호가 i일 때 왼쪽 자식 노드의 번호는 2i, 오른쪽 자식 노드의 번호는 2i+1입니다. 이 성질 덕분에 완전 이진 트리를 배열로 저장하면 공간을 크게 절약할 수 있고, 번호를 이용해 어떤 노드의 부모와 자식 노드를 찾을 수 있습니다. 이에 대해서는 뒤에서 이진 트리의 저장 방식을 설명할 때 자세히 다룹니다.

### AVL 트리(높이 균형 이진 탐색 트리)

**AVL 트리**는 높이가 균형을 이루는 이진 탐색 트리이며 다음 성질을 가집니다.

1. 빈 트리일 수 있습니다.
2. 빈 트리가 아니라면 좌우 두 서브트리의 높이 차이의 절댓값이 1을 넘지 않고, 좌우 두 서브트리도 모두 AVL 트리입니다.

레드-블랙 트리, Scapegoat 트리, 가중 균형 트리 등도 이진 탐색 트리가 심하게 퇴화하는 것을 막기 위해 사용되지만, 이들의 균형 조건은 AVL 트리의 "좌우 서브트리 높이 차이가 1을 넘지 않는다"와 같지 않습니다. 스플레이 트리(Splay Tree)는 접근 후의 조정을 통해 분할 상환(amortized) 복잡도를 보장합니다.

균형 이진 트리를 보여 드리기 전에, 먼저 다음 트리를 한번 보겠습니다.

![편향 트리](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/oblique-tree.png)

**이게 트리라고요???**

네, 이것도 트리입니다. 다만 이 트리는 이미 연결 리스트로 퇴화했고, 이를 **편향 트리**(사향 트리)라고 부릅니다.

**그러면 그냥 연결 리스트를 쓰면 되지 않나요?**

그러게 말입니다.

일반 이진 트리 자체가 연결 리스트보다 조회가 빠르다는 것을 보장하지는 않습니다. 이진 탐색 트리의 정렬성이나 다른 인덱스 관계를 활용할 때에만 트리 구조가 데이터의 **검색**과 **수정**을 더 효율적으로 만들 수 있습니다. 균형을 맞추지 않은 이진 탐색 트리는 최악의 경우 여전히 `O(n)`으로 퇴화합니다.

이진 탐색 트리가 연결 리스트로 퇴화하면 정렬 구조가 주는 조회상의 이점이 드러나기 어렵고 효율도 크게 떨어집니다. AVL 트리는 더 엄격한 높이 균형 조건으로 이런 상황을 막습니다. 즉 모든 노드의 좌우 서브트리 높이 차이가 최대 1입니다. 아래 그림과 같습니다.

![균형 이진 트리](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/balanced-binary-tree.png)

## 이진 트리의 저장

이진 트리의 저장 방식은 크게 **연결 저장**과 **순차 저장** 두 가지로 나뉩니다.

### 연결 저장

연결 리스트와 비슷하게, 이진 트리의 연결 저장은 포인터로 각 노드를 이어 붙이며 연속된 저장 공간이 필요하지 않습니다.

각 노드는 세 가지 속성을 가집니다.

- 데이터 data. data는 단일 데이터일 필요는 없으며, 상황에 따라 서로 다른 타입의 여러 데이터일 수도 있습니다.
- 왼쪽 노드 포인터 left.
- 오른쪽 노드 포인터 right.

그런데 JAVA에는 포인터가 없잖아요!

그냥 객체를 참조하면 됩니다(객체를 어디서 구하냐고는 묻지 마세요).

![연결 저장 이진 트리](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/chain-store-binary-tree.png)

### 순차 저장

순차 저장은 배열을 이용해 저장하는 방식입니다. 배열의 각 위치에는 노드의 data만 저장하고 좌우 자식 노드의 포인터는 저장하지 않으며, 자식 노드의 인덱스는 배열 첨자로 계산합니다. 루트 노드의 번호는 1이고, 각 노드 Node가 배열의 첨자 i 위치에 저장되어 있다고 하면 왼쪽 자식 노드는 2i 위치에, 오른쪽 자식 노드는 첨자 2i+1 위치에 저장됩니다.

완전 이진 트리를 배열로 순차 저장한 모습은 아래 그림과 같습니다.

![완전 이진 트리의 배열 순차 저장](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/sequential-storage.png)

아래 이진 트리를 저장하는 배열을 직접 채워 보고, 완전 이진 트리의 순차 저장과 어떻게 다른지 비교해 보세요.

![비완전 이진 트리의 배열 순차 저장](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/sequential-storage2.png)

보시다시피 저장하려는 이진 트리가 완전 이진 트리가 아니면 배열에 빈 공간이 생겨 메모리 활용률이 떨어집니다.

## 이진 트리의 순회

### 전위 순회

![전위 순회](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/preorder-traversal.png)

이진 트리의 전위 순회는 먼저 루트 노드를 출력하고, 그다음 왼쪽 서브트리를, 마지막으로 오른쪽 서브트리를 순회하는 방식입니다. 왼쪽 서브트리와 오른쪽 서브트리를 순회할 때도 같은 전위 순회 규칙을 따르므로, 재귀로 전위 순회를 구현할 수 있습니다.

코드는 다음과 같습니다.

```java
public void preOrder(TreeNode root){
    if(root == null){
        return;
    }
    System.out.println(root.data);
    preOrder(root.left);
    preOrder(root.right);
}
```

### 중위 순회

![중위 순회](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/inorder-traversal.png)

이진 트리의 중위 순회는 먼저 왼쪽 서브트리를 재귀적으로 중위 순회하고, 그다음 루트 노드의 값을 출력한 뒤, 오른쪽 서브트리를 재귀적으로 중위 순회하는 방식입니다. 손바닥으로 트리를 납작하게 누르면 부모 노드가 왼쪽 자식 노드와 오른쪽 자식 노드 사이로 눌려 들어간다고 상상하면 됩니다. 아래 그림과 같습니다.

![중위 순회](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/inorder-traversal2.png)

코드는 다음과 같습니다.

```java
public void inOrder(TreeNode root){
    if(root == null){
        return;
    }
    inOrder(root.left);
    System.out.println(root.data);
    inOrder(root.right);
}
```

### 후위 순회

![후위 순회](https://oss.javaguide.cn/github/javaguide/cs-basics/data-structure/postorder-traversal.png)

이진 트리의 후위 순회는 먼저 왼쪽 서브트리를 재귀적으로 후위 순회하고, 그다음 오른쪽 서브트리를 재귀적으로 후위 순회한 뒤, 마지막에 루트 노드의 값을 출력하는 방식입니다.

코드는 다음과 같습니다.

```java
public void postOrder(TreeNode root){
    if(root == null){
        return;
    }
    postOrder(root.left);
    postOrder(root.right);
    System.out.println(root.data);
}
```

## 면접 복기 핵심

트리 구조 면접은 보통 이진 트리 순회로 시작해 이진 탐색 트리, 균형 트리, B 트리, B+ 트리로 꼬리 질문이 이어집니다.

| 구조             | 특징                                                   | 자주 나오는 꼬리 질문                        |
| ---------------- | ------------------------------------------------------ | -------------------------------------------- |
| 이진 트리        | 각 노드는 최대 두 개의 자식 노드를 가짐                | 순회, 경로, 최소 공통 조상, 트리 구성        |
| 이진 탐색 트리   | 왼쪽 서브트리는 루트보다 작고, 오른쪽은 루트보다 큼    | 중위 순회 시 정렬됨, 연결 리스트로 퇴화      |
| AVL 트리         | 높이 균형                                              | 조회가 빠르고 삽입/삭제 시 회전이 더 잦음    |
| 레드-블랙 트리   | 근사 균형                                              | Java `TreeMap`, `HashMap` 트리화             |
| B 트리           | 다진(multi-way) 균형 탐색 트리                         | 디스크 I/O에 유리                            |
| B+ 트리          | 데이터는 보통 리프 노드에 있고 리프 노드는 정렬된 연결 리스트로 이어짐 | MySQL 인덱스, 범위 쿼리      |

이진 트리 순회 템플릿은 손으로 쓸 수 있어야 합니다.

```java
void dfs(TreeNode root) {
    if (root == null) {
        return;
    }
    // 전위 위치
    dfs(root.left);
    // 중위 위치
    dfs(root.right);
    // 후위 위치
}
```

BST 단골 답변:

- 이진 탐색 트리를 중위 순회하면 증가 수열을 얻을 수 있습니다.
- 삽입하는 데이터 자체가 정렬되어 있으면 일반 BST는 연결 리스트로 퇴화합니다.
- AVL 트리는 레드-블랙 트리보다 균형을 더 엄격하게 유지해 조회가 더 안정적입니다. 레드-블랙 트리는 균형 요구가 느슨해 삽입/삭제 시 조정 비용이 더 낮습니다.
- B+ 트리는 데이터베이스 인덱스에 적합합니다. 한 노드에 더 많은 key를 저장할 수 있어 트리 높이가 낮고, 리프 노드의 정렬된 연결 리스트는 범위 쿼리에 적합합니다.

이진 트리 알고리즘 문제는 먼저 "현재 노드가 재귀에서 어떤 역할을 맡는가"로 분류해 볼 수 있습니다.

- 경로형: 현재 노드를 경로에 추가하고 재귀가 끝나면 되돌립니다. 루트에서 리프까지의 경로와 경로 합 문제에서 흔합니다.
- 서브트리 정보형: 좌우 서브트리가 먼저 결과를 내고, 현재 노드가 이를 합칩니다. 높이, 지름, 균형 이진 트리 문제에서 흔합니다.
- 분기 합류형: 좌우 서브트리에서 각각 목표를 찾고, 현재 노드가 합류 지점인지 판단합니다. 최소 공통 조상 문제에서 흔합니다.
- 구성형: 먼저 루트 노드를 정하고, 좌우 서브트리의 구간을 나눕니다. 전위 + 중위로 이진 트리를 구성하는 문제에서 흔합니다.

## Java 코드 템플릿

레벨 순서 순회는 이진 트리 면접에서 가장 흔한 비재귀 템플릿이며, "레벨별 최댓값", "지그재그 순회", "최소 깊이" 같은 문제 대부분이 이를 변형해서 풀 수 있습니다.

```java
List<List<Integer>> levelOrder(TreeNode root) {
    List<List<Integer>> ans = new ArrayList<>();
    if (root == null) {
        return ans;
    }
    Queue<TreeNode> queue = new ArrayDeque<>();
    queue.offer(root);
    while (!queue.isEmpty()) {
        int size = queue.size();
        List<Integer> level = new ArrayList<>();
        for (int i = 0; i < size; i++) {
            TreeNode node = queue.poll();
            level.add(node.val);
            if (node.left != null) {
                queue.offer(node.left);
            }
            if (node.right != null) {
                queue.offer(node.right);
            }
        }
        ans.add(level);
    }
    return ans;
}
```

BST를 검증할 때는 현재 노드와 좌우 자식만 비교해서는 안 됩니다. 올바른 방법은 각 서브트리에 상한과 하한을 전달하는 것입니다.

```java
boolean isValidBST(TreeNode root) {
    return check(root, Long.MIN_VALUE, Long.MAX_VALUE);
}

boolean check(TreeNode node, long lower, long upper) {
    if (node == null) {
        return true;
    }
    if (node.val <= lower || node.val >= upper) {
        return false;
    }
    return check(node.left, lower, node.val) && check(node.right, node.val, upper);
}
```

최소 공통 조상(LCA)은 후위 순회 방식으로 풀 수 있습니다. 좌우 서브트리가 먼저 목표 노드를 찾고, 현재 노드는 반환값을 보고 합류 여부를 판단합니다.

```java
TreeNode lowestCommonAncestor(TreeNode root, TreeNode p, TreeNode q) {
    if (root == null || root == p || root == q) {
        return root;
    }
    TreeNode left = lowestCommonAncestor(root.left, p, q);
    TreeNode right = lowestCommonAncestor(root.right, p, q);
    if (left != null && right != null) {
        return root;
    }
    return left != null ? left : right;
}
```

이 코드의 의미는 다음과 같습니다. `p`와 `q`가 각각 좌우 서브트리에 나타나면 현재 노드가 최소 공통 조상이고, 한쪽에서만 나타나면 그쪽의 결과를 계속 위로 반환합니다.

전위 + 중위로 이진 트리를 구성할 때, 전위 배열의 첫 번째 원소가 루트 노드이고, 중위 배열에서 루트 노드의 왼쪽은 왼쪽 서브트리, 오른쪽은 오른쪽 서브트리입니다. 매번 선형 배열에서 루트 노드를 찾지 않도록 보통 먼저 해시 테이블에 중위 인덱스를 기록해 둡니다.

```java
TreeNode buildTree(int[] preorder, int[] inorder) {
    Map<Integer, Integer> index = new HashMap<>();
    for (int i = 0; i < inorder.length; i++) {
        index.put(inorder[i], i);
    }
    return build(preorder, 0, preorder.length - 1, 0, inorder.length - 1, index);
}

TreeNode build(
    int[] preorder,
    int preLeft,
    int preRight,
    int inLeft,
    int inRight,
    Map<Integer, Integer> index
) {
    if (preLeft > preRight) {
        return null;
    }
    int rootVal = preorder[preLeft];
    int rootIndex = index.get(rootVal);
    int leftSize = rootIndex - inLeft;
    TreeNode root = new TreeNode(rootVal);
    root.left = build(preorder, preLeft + 1, preLeft + leftSize, inLeft, rootIndex - 1, index);
    root.right = build(preorder, preLeft + leftSize + 1, preRight, rootIndex + 1, inRight, index);
    return root;
}
```

구성 문제에서 가장 실수하기 쉬운 부분은 구간 경계입니다. 먼저 `preLeft/preRight`와 `inLeft/inRight`의 의미를 분명히 적어 두고, 그다음 왼쪽 서브트리 크기 `leftSize`를 기준으로 전위 배열을 나누는 것을 권장합니다.

## 과정 도식과 경계 사례

이진 트리 문제는 먼저 "현재 노드가 무엇을 해야 하는가"를 판단한 뒤, 전위, 중위, 후위, 레벨 순서 중 무엇을 쓸지 정하면 됩니다.

```text
전위: 현재 노드를 먼저 처리한 뒤 좌우 서브트리를 처리. 트리 복사, 경로 구성에 적합.
중위: 왼쪽 -> 루트 -> 오른쪽. BST의 중위 결과는 정렬되어 있음.
후위: 좌우 서브트리를 먼저 처리한 뒤 현재 노드를 처리. 높이, 지름, 노드 삭제에 적합.
레벨 순서: 층별로 진행. 최단 깊이, 층별 통계, 직렬화에 적합.
```

직접 코드를 쓰기 전에 다음 경계 사례를 먼저 훑어 보는 것을 권장합니다.

- 빈 트리: 많은 문제에서 빈 리스트, `0`, `true`를 반환해야 합니다.
- 노드가 하나뿐인 경우: 재귀 종료 조건과 레벨 순서 큐가 모두 이를 처리할 수 있어야 합니다.
- 연결 리스트로 퇴화한 경우: 재귀 깊이가 `n`에 달할 수 있으므로 복잡도를 `O(logn)`으로 잘못 쓰면 안 됩니다.
- BST에 `Integer.MIN_VALUE` / `Integer.MAX_VALUE`가 존재하는 경우: 상하한은 `long`을 쓰는 것을 권장합니다.
- LCA에서 한 목표 노드가 다른 목표 노드의 조상인 경우: 목표 노드를 만나면 바로 현재 노드를 반환해야 합니다.
- 트리 구성 시 배열이 비어 있는 경우: 재귀 구간이 `preLeft > preRight`가 되며 `null`을 반환해야 합니다.

## 추천 연습 문제

- [144. 이진 트리의 전위 순회](https://leetcode.cn/problems/binary-tree-preorder-traversal/)
- [102. 이진 트리의 레벨 순서 순회](https://leetcode.cn/problems/binary-tree-level-order-traversal/)
- [98. 이진 탐색 트리 검증](https://leetcode.cn/problems/validate-binary-search-tree/)
- [236. 이진 트리의 최소 공통 조상](https://leetcode.cn/problems/lowest-common-ancestor-of-a-binary-tree/)
- [105. 전위 순회와 중위 순회 결과로 이진 트리 구성](https://leetcode.cn/problems/construct-binary-tree-from-preorder-and-inorder-traversal/)
