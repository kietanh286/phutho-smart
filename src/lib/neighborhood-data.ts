export interface NeighborhoodMetric {
  id: number;
  name: string;
  unit: string;
}

export const NEIGHBORHOOD_METRICS: NeighborhoodMetric[] = [
  { id: 0, name: 'Hộ thực tế cư trú', unit: 'hộ' },
  { id: 1, name: 'Nhân khẩu thực tế cư trú', unit: 'người' },
  { id: 2, name: 'Hộ thường trú', unit: 'hộ' },
  { id: 3, name: 'Nhân khẩu thường trú', unit: 'người' },
  { id: 4, name: 'Hộ tạm trú', unit: 'hộ' },
  { id: 5, name: 'Nhân khẩu tạm trú', unit: 'người' },
  { id: 6, name: 'Đối tượng thuộc diện quản lý', unit: 'người' },
  { id: 7, name: 'Cơ sở kinh doanh có điều kiện về ANTT', unit: 'cơ sở' },
  { id: 8, name: 'Nhà ngăn phòng cho thuê', unit: 'nhà' },
  { id: 9, name: 'Vụ xử lý vi phạm hành chính', unit: 'vụ' },
  { id: 10, name: 'Vụ theo mục “Phạm pháp hình sự”', unit: 'vụ' },
  { id: 11, name: 'Vụ mâu thuẫn trong nhân dân', unit: 'vụ' },
  { id: 12, name: 'Vụ cháy', unit: 'vụ' },
  { id: 13, name: 'Hồ sơ về ma túy đã lập', unit: 'hồ sơ' },
];

const RAW_18_WARDS: (number | null)[][] = [
  [955, 2943, 520, 2230, 201, 624, 9, 0, 10, 2, 3, 0, 2, 0, 0, 7, 0, null, 0, 0, 0],
  [932, 3031, 456, 1737, 327, 625, 14, 2, 6, 1, 1, 0, 0, 0, 3, 10, 1, null, 1, 1, 0],
  [721, 2261, 564, 1890, 157, 371, 18, 1, 7, 0, 0, 1, 1, 1, 1, 14, 0, null, 1, 0, 0],
  [955, 2943, 701, 2539, 254, 404, 21, 2, 6, 5, 1, 0, 0, 0, 2, 19, 0, null, 1, 1, 0],
  [1281, 3823, 595, 1943, 686, 1880, 18, 1, 0, 0, 5, 2, 0, 1, 3, 12, 0, null, 0, 0, 0],
  [717, 2731, 514, 2513, 203, 218, 23, 1, 5, 6, 3, 4, 0, 0, 4, 72, 2, null, 0, 0, 2],
  [731, 2243, 534, 1865, 197, 378, 53, 2, 3, 2, 2, 2, 0, 0, 2, 49, 0, null, 1, 1, 0],
  [630, 2264, 507, 1999, 123, 265, 37, 1, 3, 0, 1, 4, 0, 0, 3, 30, 0, null, 0, 1, 0],
  [759, 2178, 568, 1862, 175, 286, 51, 2, 3, 4, 1, 1, 0, 0, 1, 50, 1, null, 2, null, null],
  [750, 2173, 368, 1586, 382, 494, 33, 6, 8, 4, 1, 2, 1, 2, 2, 23, 3, null, 1, 1, 4],
  [684, 2856, 432, 2539, 252, 317, 58, 1, 12, 10, 0, 5, 0, 3, 2, 43, 3, 4, 0, 0, 1],
  [796, 2516, 707, 2404, 89, 112, 60, 0, 9, 0, 0, 10, 0, 2, 1, 44, 3, null, 0, 0, 0],
  [852, 3722, 734, 2965, 118, 757, 48, 0, 7, 1, 3, 1, 0, 1, 1, 39, 6, null, 0, 0, 1],
  [585, 2631, 426, 1915, 159, 716, 48, 0, 4, 0, 0, 3, 0, 1, 9, 37, 2, null, 0, 0, 0],
  [723, 2576, 628, 2440, 95, 136, 51, 1, 2, 1, 1, 5, 0, 1, 1, 39, 5, null, null, null, 1],
  [832, 2471, 675, 2248, 157, 223, 67, 3, 3, 1, 1, 2, 0, 0, 1, 65, 0, null, 0, 0, 3],
  [943, 2779, 686, 2483, 257, 296, 66, 1, 2, 0, 0, 3, 0, 3, 2, 58, 0, null, 0, 0, 1],
  [793, 2603, 692, 2483, 101, 120, 18, 1, 0, 0, 0, 2, 0, 3, 1, 12, 0, null, 1, 1, 0],
];

const DRUG_FILES: (number | null)[] = [
  0, 0, 3, 0, 2, 3, 2, 4, 0, 3, 4, 4, 2, 2, 3, 1, 2, null,
];

export const NEIGHBORHOOD_ROWS: (number | null)[][] = RAW_18_WARDS.map(
  (r, i) => [...r.slice(0, 11), i === 5 ? 1 : 0, i === 5 ? 1 : 0, DRUG_FILES[i]]
);

export function getNeighborhoodNotes(scopeId: number): string[] {
  const notes: string[] = [];
  NEIGHBORHOOD_ROWS.forEach((r, i) => {
    const id = i + 1;
    if (scopeId && scopeId !== id) return;
    const add = (s: string) => notes.push(`Khu phố ${id} — ${s}`);
    const dh = (r[0] ?? 0) - (r[2] ?? 0) - (r[4] ?? 0);
    const dn = (r[1] ?? 0) - (r[3] ?? 0) - (r[5] ?? 0);
    if (dh || dn) {
      add(
        `Tổng thực tế cao hơn tổng thường trú và tạm trú ${[
          dh ? `${dh} hộ` : '',
          dn ? `${dn} nhân khẩu` : '',
        ]
          .filter(Boolean)
          .join(' và ')}.`
      );
    }
    const groups = RAW_18_WARDS[i]
      .slice(11, 18)
      .reduce<number>((a, b) => a + (b ?? 0), 0);
    if (groups !== r[6]) {
      add(
        `Ghi tổng ${r[6]} người thuộc diện quản lý, cộng các nhóm được ${groups} lượt.${
          id === 14 ? ' Có trường hợp được ghi ở nhiều nhóm.' : ''
        }`
      );
    }
    const sites = RAW_18_WARDS[i]
      .slice(18, 21)
      .reduce<number>((a, b) => a + (b ?? 0), 0);
    if (sites !== r[7]) {
      add(
        `Ghi tổng ${r[7]} cơ sở có điều kiện, phần chi tiết theo loại hình cộng được ${sites}.`
      );
    }
    if (id === 2) {
      add(
        'Ghi tổng 1 vụ hình sự, phần diễn giải liệt kê 2 vụ. Số liệu tổng hợp dùng số tại dòng tổng.'
      );
    }
    if (id === 9) {
      add('Đang quản lý 1 hồ sơ sau cai. Báo cáo không ghi lập mới hồ sơ này.');
    }
    if (id === 18) {
      add(
        'Mục hồ sơ về ma túy để trống. Tổng toàn phường là số hồ sơ đã lập có xác nhận trong các báo cáo.'
      );
    }
  });
  return notes;
}
