import React, { useState } from 'react';

export const INDIAN_CITIES_BY_STATE = {
  'Andhra Pradesh': ['Amaravati', 'Visakhapatnam', 'Vijayawada', 'Tirupati'],
  'Arunachal Pradesh': ['Itanagar', 'Naharlagun'],
  Assam: ['Guwahati', 'Dibrugarh', 'Silchar'],
  Bihar: ['Patna', 'Gaya', 'Muzaffarpur'],
  Chhattisgarh: ['Raipur', 'Bhilai', 'Bilaspur'],
  Goa: ['Panaji', 'Margao', 'Vasco da Gama'],
  Gujarat: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot'],
  Haryana: ['Gurugram', 'Faridabad', 'Panipat', 'Ambala'],
  'Himachal Pradesh': ['Shimla', 'Dharamshala', 'Manali'],
  Jharkhand: ['Ranchi', 'Jamshedpur', 'Dhanbad'],
  Karnataka: ['Bengaluru', 'Mysuru', 'Mangaluru', 'Hubballi'],
  Kerala: ['Thiruvananthapuram', 'Kochi', 'Kozhikode', 'Thrissur'],
  'Madhya Pradesh': ['Bhopal', 'Indore', 'Jabalpur', 'Gwalior'],
  Maharashtra: ['Mumbai', 'Pune', 'Nagpur', 'Nashik', 'Kolhapur'],
  Manipur: ['Imphal', 'Thoubal'],
  Meghalaya: ['Shillong', 'Tura'],
  Mizoram: ['Aizawl', 'Lunglei'],
  Nagaland: ['Kohima', 'Dimapur'],
  Odisha: ['Bhubaneswar', 'Cuttack', 'Rourkela'],
  Punjab: ['Amritsar', 'Ludhiana', 'Jalandhar', 'Patiala'],
  Rajasthan: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota'],
  Sikkim: ['Gangtok', 'Namchi'],
  'Tamil Nadu': ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli'],
  Telangana: ['Hyderabad', 'Warangal', 'Nizamabad'],
  Tripura: ['Agartala', 'Udaipur'],
  'Uttar Pradesh': ['Lucknow', 'Kanpur', 'Varanasi', 'Agra', 'Prayagraj', 'Noida'],
  Uttarakhand: ['Dehradun', 'Haridwar', 'Haldwani'],
  'West Bengal': ['Kolkata', 'Siliguri', 'Durgapur'],
  'Andaman and Nicobar Islands': ['Port Blair'],
  Chandigarh: ['Chandigarh'],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 'Silvassa'],
  Delhi: ['New Delhi'],
  'Jammu and Kashmir': ['Srinagar', 'Jammu'],
  Ladakh: ['Leh', 'Kargil'],
  Lakshadweep: ['Kavaratti'],
  Puducherry: ['Puducherry', 'Karaikal'],
};

const INDIAN_LOCATIONS = Object.entries(INDIAN_CITIES_BY_STATE)
  .flatMap(([state, cities]) => cities.map((city) => `${city}, ${state}, India`))
  .sort((first, second) => first.localeCompare(second));
const INDIAN_LOCATION_SET = new Set(INDIAN_LOCATIONS);
const OTHER_OPTION = 'Other';

export default function LocationField({ id, value = '', onChange }) {
  const [isCustom, setIsCustom] = useState(Boolean(value && !INDIAN_LOCATION_SET.has(value)));
  const [searchValue, setSearchValue] = useState(
    INDIAN_LOCATION_SET.has(value) ? value : '',
  );
  const datalistId = `${id}-locations`;

  const handleSearchChange = (event) => {
    const nextValue = event.target.value;
    if (nextValue === OTHER_OPTION) {
      setIsCustom(true);
      onChange('');
    } else if (INDIAN_LOCATION_SET.has(nextValue)) {
      setIsCustom(false);
      setSearchValue(nextValue);
      onChange(nextValue);
    } else {
      setSearchValue(nextValue);
    }
  };

  const handleSearchBlur = () => {
    const customValue = searchValue.trim();
    if (customValue && !INDIAN_LOCATION_SET.has(customValue)) {
      setIsCustom(true);
      onChange(customValue);
    }
  };

  return (
    <div className="form-group location-field">
      <label className="input-label" htmlFor={id}>Location</label>
      {!isCustom ? (
        <>
          <input
            id={id}
            className="craft-input"
            type="search"
            list={datalistId}
            value={searchValue}
            onChange={handleSearchChange}
            onBlur={handleSearchBlur}
            placeholder="Search Indian city or choose Other"
            autoComplete="off"
          />
          <datalist id={datalistId}>
            {INDIAN_LOCATIONS.map((location) => (
              <option value={location} key={location} />
            ))}
            <option value={OTHER_OPTION} />
          </datalist>
        </>
      ) : (
        <>
          <select
            id={id}
            className="craft-input location-other-select"
            value={OTHER_OPTION}
            onChange={(event) => {
              if (event.target.value !== OTHER_OPTION) {
                setIsCustom(false);
                setSearchValue(event.target.value);
                onChange(event.target.value);
              }
            }}
          >
            <option value={OTHER_OPTION}>Other (enter your location)</option>
            {INDIAN_LOCATIONS.map((location) => (
              <option value={location} key={location}>{location}</option>
            ))}
          </select>
          <input
            className="craft-input location-custom-input"
            type="text"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            maxLength={100}
            placeholder="Enter city, state, and country"
            aria-label="Enter a custom location"
          />
          <button
            type="button"
            className="location-switch-button"
            onClick={() => {
              setIsCustom(false);
              setSearchValue('');
              onChange('');
            }}
          >
            Choose a listed Indian location
          </button>
        </>
      )}
    </div>
  );
}
