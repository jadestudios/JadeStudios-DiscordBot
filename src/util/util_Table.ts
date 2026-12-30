/**
* @file util_table.ts - Previously known as table.js
* @function Builds a uniformed table when provided data in the form of strings
* @author thenerdoflight @ Jade Studios
*         jadestudios.uk
*/

type Alignment = "left" | "center" | "right";

export class Table {

	private readonly data: string[][] = [];
	private readonly sizes: number[] = [];

	/**
	* @constructor -  new Table object
	*
	* @param {number} columns
	*    int > 0 - must match the amount of data columns provided later
	* @param {number} padding
	*    int > 0 - provides padding for the whitespace in the table
	* @param {string}
	*   alignment [left, center, right] - aligns the text within the table
	*/
	constructor(private readonly columns: number, private readonly padding: number, private readonly alignment: Alignment) { }

	/**
	* @function Adds data into the Table object and updates the column sizing
	* @param {array} data array of data up to or greater than the size of columns from the constructor
	* @returns
	*        1 on success
	*        0 on fail
	*/
	public add(data: string[]): 0 | 1 {
		if (data.length < this.columns) {
			return 0;
		}

		const row = data.slice(0, this.columns);
		this.data.push(row);
		row.forEach((cell, i) => {
			this.sizes[i] = Math.max(this.sizes[i] ?? 0, cell.length + this.padding);
		});
		return 1;
	}

	/**
	* toString()
	* @function
	*        makes a table and returns a string representation of the table
	* @returns
	*        table as a string or an empty string on fail
	*/
	public toString(): string {
		if (this.data.length === 0) {
			console.error("util_Table.ts: No data in table");
			return '';
		}

		const lines = this.sizes.map(size => '═'.repeat(size));
		const middle = `╠${lines.join('╬')}╣\n`;
		const rows = this.data.map(row => `║${row.map((cell, i) => this.align(cell, this.sizes[i])).join('║')}║\n`);

		return `╔${lines.join('╦')}╗\n` + rows.join(middle) + `╚${lines.join('╩')}╝\n`;
	}

	private align(cell: string, size: number): string {
		switch (this.alignment) {
			case 'left': return cell.padEnd(size);
			case 'right': return cell.padStart(size);
			case 'center': {
				const left = Math.ceil(size / 2) - Math.ceil(cell.length / 2);
				return (' '.repeat(left) + cell).padEnd(size);
			}
		}
	}
}
