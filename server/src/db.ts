import fs from 'fs';
import path from 'path';

export interface Problem {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  category: string;
  description: string;
  constraints: string[];
  inputExample: string;
  outputExample: string;
  timeComplexity: string;
  spaceComplexity: string;
  hints: string[];
  starterCode: Record<string, string>;
  solutionCode: string; // The instrumentable JS solution
}

export interface Note {
  problemId: string;
  content: string;
  updatedAt: string;
}

export interface Whiteboard {
  id: string;
  title: string;
  elements: any[];
  updatedAt: string;
}

export interface Submission {
  id: string;
  problemId: string;
  code: string;
  language: string;
  status: 'Accepted' | 'Failed';
  timestamp: string;
}

interface DatabaseSchema {
  problems: Problem[];
  bookmarks: string[];
  notes: Record<string, string>;
  whiteboards: Whiteboard[];
  submissions: Submission[];
}

const DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

const INITIAL_PROBLEMS: Problem[] = [
  {
    id: 'binary-search',
    title: 'Binary Search',
    difficulty: 'Easy',
    category: 'Binary Search',
    description: 'Given an array of integers nums which is sorted in ascending order, and an integer target, write a function to search target in nums. If target exists, then return its index. Otherwise, return -1.',
    constraints: [
      '1 <= nums.length <= 10^4',
      '-10^4 < nums[i], target < 10^4',
      'All the integers in nums are unique.',
      'nums is sorted in ascending order.'
    ],
    inputExample: 'nums = [-1,0,3,5,9,12], target = 9',
    outputExample: '4',
    timeComplexity: 'O(log N)',
    spaceComplexity: 'O(1)',
    hints: [
      'Find the middle element of the current search range.',
      'If mid matches the target, you are done.',
      'If target is greater than mid, narrow search to the right half; otherwise, the left half.'
    ],
    starterCode: {
      javascript: `function search(nums, target) {
  let left = 0;
  let right = nums.length - 1;
  
  while (left <= right) {
    let mid = Math.floor((left + right) / 2);
    if (nums[mid] === target) {
      return mid;
    } else if (nums[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  return -1;
}`,
      python: `def search(nums: List[int], target: int) -> int:
    left, right = 0, len(nums) - 1
    while left <= right:
        mid = (left + right) // 2
        if nums[mid] == target:
            return mid
        elif nums[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1`
    },
    solutionCode: `function search(nums, target) {
  let left = 0;
  let right = nums.length - 1;
  while (left <= right) {
    let mid = Math.floor((left + right) / 2);
    if (nums[mid] === target) {
      return mid;
    } else if (nums[mid] < target) {
      left = mid + 1;
    } else {
      right = mid - 1;
    }
  }
  return -1;
}
return search(arg0, arg1);`
  },
  {
    id: 'two-sum',
    title: 'Two Sum II - Input Array Is Sorted',
    difficulty: 'Medium',
    category: 'Two Pointer',
    description: 'Given a 1-indexed array of integers numbers that is already sorted in non-decreasing order, find two numbers such that they add up to a specific target number.',
    constraints: [
      '2 <= numbers.length <= 3 * 10^4',
      '-1000 <= numbers[i] <= 1000',
      'numbers is sorted in non-decreasing order.',
      '-1000 <= target <= 1000'
    ],
    inputExample: 'numbers = [2,7,11,15], target = 9',
    outputExample: '[1, 2]',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(1)',
    hints: [
      'Initialize left pointer at the start and right pointer at the end.',
      'Compute the sum of elements at left and right pointers.',
      'If the sum matches, return their 1-indexed positions. If sum is smaller, increment left; else, decrement right.'
    ],
    starterCode: {
      javascript: `function twoSum(numbers, target) {
  let left = 0;
  let right = numbers.length - 1;
  
  while (left < right) {
    let sum = numbers[left] + numbers[right];
    if (sum === target) {
      return [left + 1, right + 1];
    } else if (sum < target) {
      left++;
    } else {
      right--;
    }
  }
  return [];
}`,
      python: `def twoSum(numbers: List[int], target: int) -> List[int]:
    left, right = 0, len(numbers) - 1
    while left < right:
        curr_sum = numbers[left] + numbers[right]
        if curr_sum == target:
            return [left + 1, right + 1]
        elif curr_sum < target:
            left += 1
        else:
            right -= 1
    return []`
    },
    solutionCode: `function twoSum(numbers, target) {
  let left = 0;
  let right = numbers.length - 1;
  while (left < right) {
    let sum = numbers[left] + numbers[right];
    if (sum === target) {
      return [left + 1, right + 1];
    } else if (sum < target) {
      left++;
    } else {
      right--;
    }
  }
  return [];
}
return twoSum(arg0, arg1);`
  },
  {
    id: 'climbing-stairs',
    title: 'Climbing Stairs',
    difficulty: 'Easy',
    category: 'Dynamic Programming',
    description: 'You are climbing a staircase. It takes n steps to reach the top. Each time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?',
    constraints: [
      '1 <= n <= 45'
    ],
    inputExample: 'n = 3',
    outputExample: '3',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(N) / O(1)',
    hints: [
      'To reach step i, you could have come from step i-1 or step i-2.',
      'So, ways(i) = ways(i-1) + ways(i-2).',
      'Solve iteratively or with memoization.'
    ],
    starterCode: {
      javascript: `function climbStairs(n) {
  let dp = new Array(n + 1).fill(0);
  dp[1] = 1;
  dp[2] = 2;
  
  for (let i = 3; i <= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2];
  }
  return dp[n];
}`,
      python: `def climbStairs(n: int) -> int:
    if n <= 2:
        return n
    dp = [0] * (n + 1)
    dp[1], dp[2] = 1, 2
    for i in range(3, n + 1):
        dp[i] = dp[i-1] + dp[i-2]
    return dp[n]`
    },
    solutionCode: `function climbStairs(n) {
  if (n <= 2) return n;
  let dp = new Array(n + 1).fill(0);
  dp[1] = 1;
  tracer.memoize('1', 1, 3);
  dp[2] = 2;
  tracer.memoize('2', 2, 4);
  
  for (let i = 3; i <= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2];
    tracer.memoize(String(i), dp[i], 7);
  }
  return dp[n];
}
return climbStairs(arg0);`
  },
  {
    id: 'invert-tree',
    title: 'Invert Binary Tree',
    difficulty: 'Easy',
    category: 'Tree',
    description: 'Given the root of a binary tree, invert the tree, and return its root.',
    constraints: [
      'The number of nodes in the tree is in the range [0, 100].',
      '-100 <= Node.val <= 100'
    ],
    inputExample: 'root = [4,2,7,1,3,6,9]',
    outputExample: '[4,7,2,9,6,3,1]',
    timeComplexity: 'O(N)',
    spaceComplexity: 'O(H) where H is tree height',
    hints: [
      'Perform a traversal (DFS/BFS) on the tree.',
      'Swap the left child and right child of each node visited.'
    ],
    starterCode: {
      javascript: `function invertTree(root) {
  if (!root) return null;
  
  let temp = root.left;
  root.left = invertTree(root.right);
  root.right = invertTree(temp);
  
  return root;
}`,
      python: `def invertTree(root: Optional[TreeNode]) -> Optional[TreeNode]:
    if not root:
        return None
    root.left, root.right = invertTree(root.right), invertTree(root.left)
    return root`
    },
    solutionCode: `function invertTree(root) {
  if (!root) return null;
  tracer.visit(root._id, 2);
  
  let temp = root.left;
  root.left = invertTree(root.right);
  root.right = invertTree(temp);
  
  return root;
}
return invertTree(arg0);`
  }
];

export class Database {
  private static data: DatabaseSchema = {
    problems: INITIAL_PROBLEMS,
    bookmarks: [],
    notes: {},
    whiteboards: [],
    submissions: []
  };

  static init() {
    const dir = path.dirname(DB_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    if (fs.existsSync(DB_PATH)) {
      try {
        const fileContent = fs.readFileSync(DB_PATH, 'utf-8');
        const loaded = JSON.parse(fileContent);
        this.data = {
          problems: loaded.problems || INITIAL_PROBLEMS,
          bookmarks: loaded.bookmarks || [],
          notes: loaded.notes || {},
          whiteboards: loaded.whiteboards || [],
          submissions: loaded.submissions || []
        };
      } catch (err) {
        console.error('Failed to parse database file, rewriting default structure.', err);
        this.save();
      }
    } else {
      this.save();
    }
  }

  private static save() {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write database file:', err);
    }
  }

  // Problems
  static getProblems() {
    return this.data.problems;
  }

  static getProblemById(id: string) {
    return this.data.problems.find(p => p.id === id);
  }

  static addProblem(problem: Problem) {
    this.data.problems.push(problem);
    this.save();
    return problem;
  }

  // Bookmarks
  static getBookmarks() {
    return this.data.bookmarks;
  }

  static toggleBookmark(problemId: string) {
    const index = this.data.bookmarks.indexOf(problemId);
    if (index >= 0) {
      this.data.bookmarks.splice(index, 1);
    } else {
      this.data.bookmarks.push(problemId);
    }
    this.save();
    return this.data.bookmarks;
  }

  // Notes
  static getNotes() {
    return this.data.notes;
  }

  static saveNote(problemId: string, content: string) {
    this.data.notes[problemId] = content;
    this.save();
    return content;
  }

  // Whiteboards
  static getWhiteboards() {
    return this.data.whiteboards;
  }

  static saveWhiteboard(whiteboard: Whiteboard) {
    const idx = this.data.whiteboards.findIndex(w => w.id === whiteboard.id);
    if (idx >= 0) {
      this.data.whiteboards[idx] = whiteboard;
    } else {
      this.data.whiteboards.push(whiteboard);
    }
    this.save();
    return whiteboard;
  }

  static deleteWhiteboard(id: string) {
    this.data.whiteboards = this.data.whiteboards.filter(w => w.id !== id);
    this.save();
    return id;
  }

  // Submissions
  static getSubmissions() {
    return this.data.submissions;
  }

  static addSubmission(submission: Submission) {
    this.data.submissions.unshift(submission);
    this.save();
    return submission;
  }
}
