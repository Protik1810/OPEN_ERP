const ExcelJS = require('exceljs');

class ExcelService {
    /**
     * Generate and download an Excel file
     * @param {Object} res - Express response object
     * @param {String} filename - Name of the file
     * @param {Array} columns - Array of column definitions { header: 'Name', key: 'name', width: 30 }
     * @param {Array} data - Array of data objects
     */
    static async generate(res, filename, columns, data) {
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Sheet 1');

        worksheet.columns = columns;

        // Style header
        worksheet.getRow(1).font = { bold: true };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FFE0E0E0' }
        };

        // Add rows
        worksheet.addRows(data);

        // Set response headers
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);

        await workbook.xlsx.write(res);
        res.end();
    }
}

module.exports = ExcelService;
