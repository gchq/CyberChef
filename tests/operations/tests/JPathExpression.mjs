/**
 * JPathExpression tests.
 *
 * @copyright Crown Copyright 2027
 * @license Apache-2.0
 */
import TestRegister from "../../lib/TestRegister.mjs";

/**
 * input data, expressions, and results from https://goessner.net/articles/JsonPath/
 */

const inputData = `{ "store": {
    "book": [ 
      { "category": "reference",
        "author": "Nigel Rees",
        "title": "Sayings of the Century",
        "price": 8.95
      },
      { "category": "fiction",
        "author": "Evelyn Waugh",
        "title": "Sword of Honour",
        "price": 12.99
      },
      { "category": "fiction",
        "author": "Herman Melville",
        "title": "Moby Dick",
        "isbn": "0-553-21311-3",
        "price": 8.99
      },
      { "category": "fiction",
        "author": "J. R. R. Tolkien",
        "title": "The Lord of the Rings",
        "isbn": "0-395-19395-8",
        "price": 22.99
      }
    ],
    "bicycle": {
      "color": "red",
      "price": 19.95
    }
  }
}
`;

TestRegister.addTests([
    {
        name: "JPathExpression: empty input/expression",
        input: "",
        expectedOutput: "Invalid input JSON: Unexpected end of JSON input",
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["", "\\n"]
            }
        ],
    },
    {
        name: "JPathExpression: empty expression",
        input: inputData,
        expectedOutput: "",
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["", "\\n"]
            }
        ],
    },
    {
        name: "JPathExpression: the authors of all books in the store",
        input: inputData,
        expectedOutput: '"Nigel Rees","Evelyn Waugh","Herman Melville","J. R. R. Tolkien"',
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$.store.book[*].author", ","]
            }
        ],
    },
    {
        name: "JPathExpression: all authors",
        input: inputData,
        expectedOutput: '"Nigel Rees","Evelyn Waugh","Herman Melville","J. R. R. Tolkien"',
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$..author", ","]
            }
        ],
    },
    {
        name: "JPathExpression: all things in store",
        input: inputData,
        expectedOutput: '[{"category":"reference","author":"Nigel Rees","title":"Sayings of the Century","price":8.95},{"category":"fiction","author":"Evelyn Waugh","title":"Sword of Honour","price":12.99},{"category":"fiction","author":"Herman Melville","title":"Moby Dick","isbn":"0-553-21311-3","price":8.99},{"category":"fiction","author":"J. R. R. Tolkien","title":"The Lord of the Rings","isbn":"0-395-19395-8","price":22.99}],{"color":"red","price":19.95}',
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$.store.*", ","]
            }
        ],
    },
    {
        name: "JPathExpression: the price of everything in the store",
        input: inputData,
        expectedOutput: "8.95,12.99,8.99,22.99,19.95",
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$.store..price", ","]
            }
        ],
    },
    {
        name: "JPathExpression: the third book",
        input: inputData,
        expectedOutput: '{"category":"fiction","author":"Herman Melville","title":"Moby Dick","isbn":"0-553-21311-3","price":8.99}',
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$..book[2]", ","]
            }
        ],
    },
    {
        name: "JPathExpression: the last book in order",
        input: inputData,
        expectedOutput: '{"category":"fiction","author":"J. R. R. Tolkien","title":"The Lord of the Rings","isbn":"0-395-19395-8","price":22.99}',
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$..book[(@.length-1)]", ","]
            }
        ],
    },
    {
        name: "JPathExpression: the last book in order - -ve array offset with empty range",
        input: inputData,
        expectedOutput: '{"category":"fiction","author":"J. R. R. Tolkien","title":"The Lord of the Rings","isbn":"0-395-19395-8","price":22.99}',
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$..book[-1:]", ","]
            }
        ],
    },
    {
        name: "JPathExpression: the first two books",
        input: inputData,
        expectedOutput: '{"category":"reference","author":"Nigel Rees","title":"Sayings of the Century","price":8.95},{"category":"fiction","author":"Evelyn Waugh","title":"Sword of Honour","price":12.99}',
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$..book[0,1]", ","]
            }
        ],
    },
    {
        name: "JPathExpression: the first two books - array range",
        input: inputData,
        expectedOutput: '{"category":"reference","author":"Nigel Rees","title":"Sayings of the Century","price":8.95},{"category":"fiction","author":"Evelyn Waugh","title":"Sword of Honour","price":12.99}',
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$..book[:2]", ","]
            }
        ],
    },
    {
        name: "JPathExpression: filter all books with isbn number",
        input: inputData,
        expectedOutput: '{"category":"fiction","author":"Herman Melville","title":"Moby Dick","isbn":"0-553-21311-3","price":8.99},{"category":"fiction","author":"J. R. R. Tolkien","title":"The Lord of the Rings","isbn":"0-395-19395-8","price":22.99}',
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$..book[?(@.isbn)]", ","]
            }
        ],
    },
    {
        name: "JPathExpression: filter all books cheapier than 10",
        input: inputData,
        expectedOutput: '{"category":"reference","author":"Nigel Rees","title":"Sayings of the Century","price":8.95},{"category":"fiction","author":"Herman Melville","title":"Moby Dick","isbn":"0-553-21311-3","price":8.99}',
        recipeConfig: [
            {
                "op": "JPath expression",
                "args": ["$..book[?(@.price<10)]", ","]
            }
        ],
    },
]);
