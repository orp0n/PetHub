import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getApiError } from '../api/client';
import InnerLayout from '../components/InnerLayout';
import { usePetHub } from '../context/PetHubContext';
import { SWATCH_GRADS } from '../data/seed';
import { BANGLADESH_DIVISIONS } from '../data/bangladeshDivisions';

const MAX_PHOTOS = 5;

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error(`${file.name} is not a valid image.`));
      img.onload = () => {
        const max = 720;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Could not process the selected photo.'));
          return;
        }
        context.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function PostPetPage() {
  const navigate = useNavigate();
  const { user } = usePetHub();

  const [name, setName] = useState('');
  const [species, setSpecies] = useState('Dogs');
  const [breed, setBreed] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('Female');
  const [health, setHealth] = useState('');
  const [city, setCity] = useState('Dhaka');
  const [area, setArea] = useState('');
  const [desc, setDesc] = useState('');
  const [pick, setPick] = useState(0);
  const [photos, setPhotos] = useState([]);
  const [error, setError] = useState('');

  const handlePhotoChange = async (e) => {
    const selected = Array.from(e.target.files || []);
    e.target.value = '';
    if (!selected.length) return;
    if (photos.length + selected.length > MAX_PHOTOS) {
      setError(`Add up to ${MAX_PHOTOS} photos per listing.`);
      return;
    }

    setError('');
    try {
      const addedPhotos = await Promise.all(selected.map(readPhoto));
      setPhotos((current) => [...current, ...addedPhotos]);
    } catch (err) {
      setError(err.message || 'Could not process the selected photos.');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const cleanName = name.trim();
    const cleanBreed = breed.trim();
    const cleanAge = age.trim();
    const place = area.trim() + ', ' + city;
    const cleanDesc = desc.trim();

    if (cleanName.length < 2) return setError('Give the pet a name.');
    if (!cleanBreed) return setError('Add the breed (write "Local" if mixed).');
    if (!cleanAge) return setError('Add the age, for example "8 mo" or "2 yr".');
    if (cleanDesc.length < 20) return setError('Write at least a sentence about the pet.');

    try {
      const res = await api.post('/listings', {
        name: cleanName,
        species,
        breed: cleanBreed,
        age: cleanAge,
        gender,
        place,
        shelter: user.name,
        health: health.trim() || 'Not specified',
        desc: cleanDesc,
        g: SWATCH_GRADS[pick],
        images: photos,
        owner: user.email,
      });
      navigate(`/pet-details?id=${res.data.listing.id}&posted=1`);
    } catch (err) {
      setError(getApiError(err, 'Failed to publish listing.'));
    }
  };

  return (
    <InnerLayout activeNav="adopt" pageClass="post-pet-page" title="Post a pet | PetHub">
      <div className="wrap">
        <div className="pagehead">
          <div>
            <h1>Post a pet for adoption</h1>
            <p>Rehoming is free. Add clear details so the right family finds them.</p>
          </div>
          <Link className="btn btn-ghost" to="/adopt">
            Back to pets
          </Link>
        </div>

        <div className="postwrap">
          <div className="formcard glass">
            <h2>Pet details</h2>
            <p className="sub">You can edit or remove the post later from your dashboard.</p>
            <div className={`err${error ? ' on' : ''}`} id="err">
              {error}
            </div>
            <form id="form" noValidate onSubmit={handleSubmit}>
              <div className="row2">
                <div>
                  <label className="fld" htmlFor="name">
                    Pet name
                  </label>
                  <input
                    className="inp"
                    id="name"
                    placeholder="e.g. Mithu"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div>
                  <label className="fld" htmlFor="species">
                    Species
                  </label>
                  <select
                    className="inp"
                    id="species"
                    value={species}
                    onChange={(e) => setSpecies(e.target.value)}
                  >
                    <option>Dogs</option>
                    <option>Cats</option>
                    <option>Others</option>
                  </select>
                </div>
              </div>

              <div className="row2">
                <div>
                  <label className="fld" htmlFor="breed">
                    Breed
                  </label>
                  <input
                    className="inp"
                    id="breed"
                    placeholder="e.g. Persian mix"
                    value={breed}
                    onChange={(e) => setBreed(e.target.value)}
                  />
                </div>
                <div>
                  <label className="fld" htmlFor="age">
                    Age
                  </label>
                  <input
                    className="inp"
                    id="age"
                    placeholder="e.g. 8 mo"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                  />
                </div>
              </div>

              <div className="row2">
                <div>
                  <label className="fld" htmlFor="gender">
                    Gender
                  </label>
                  <select
                    className="inp"
                    id="gender"
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                  >
                    <option>Female</option>
                    <option>Male</option>
                  </select>
                </div>
                <div>
                  <label className="fld" htmlFor="health">
                    Health
                  </label>
                  <input
                    className="inp"
                    id="health"
                    placeholder="e.g. Vaccinated, neutered"
                    value={health}
                    onChange={(e) => setHealth(e.target.value)}
                  />
                </div>
              </div>

              <div className="row2">
                <div>
                  <label className="fld" htmlFor="city">
                    City
                  </label>
                  <select
                    className="inp"
                    id="city"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  >
                    {BANGLADESH_DIVISIONS.map((division) => (
                      <option key={division}>{division}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="fld" htmlFor="area">
                    Area
                  </label>
                  <input
                    className="inp"
                    id="area"
                    placeholder="e.g. Dhanmondi"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                  />
                </div>
              </div>

              <label className="fld" htmlFor="desc">
                About the pet
              </label>
              <textarea
                className="inp"
                id="desc"
                placeholder="Temperament, what they eat, how they are with children or other pets, and why you are rehoming."
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
              ></textarea>

              <label className="fld" htmlFor="pphoto">
                Pet photos
              </label>
              <div className="photoUpload">
                <label className="filelabel" htmlFor="pphoto">
                  Add photos
                </label>
                <input
                  id="pphoto"
                  type="file"
                  accept="image/*"
                  multiple
                  style={{ display: 'none' }}
                  onChange={handlePhotoChange}
                />
                <span className="tiny muted" id="pnote">
                  {photos.length} of {MAX_PHOTOS} photos
                </span>
              </div>
              <div className="preview photo-previews" id="preview">
                {photos.map((photo, index) => (
                  <div className="photo-preview" key={`${index}-${photo.slice(0, 30)}`}>
                    <img src={photo} alt={`Pet photo ${index + 1} preview`} />
                    <button
                      type="button"
                      className="photo-remove"
                      aria-label={`Remove photo ${index + 1}`}
                      onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <label className="fld" style={{ marginTop: 16 }}>
                Colour (used when there is no photo)
              </label>
              <div className="swatches" id="sws">
                {SWATCH_GRADS.map((g, i) => (
                  <button
                    key={i}
                    type="button"
                    className={`sw${i === pick ? ' on' : ''}`}
                    style={{ background: `linear-gradient(150deg,${g[0]},${g[1]})` }}
                    onClick={() => setPick(i)}
                  />
                ))}
              </div>

              <button className="btn btn-primary btn-block" type="submit">
                Publish listing
              </button>
            </form>
          </div>

          <aside className="tips glass">
            <h2 style={{ fontSize: 16 }}>A better post gets a better home</h2>
            <ul>
              <li>Use the pet's name and age. Adopters filter by both.</li>
              <li>Say how they are with children, cats and other dogs.</li>
              <li>Mention vaccinations and any ongoing medicine.</li>
              <li>Never ask for money for a pet. PetHub is free rehoming only.</li>
              <li>Meeting the adopter in person is always your choice.</li>
            </ul>
          </aside>
        </div>
      </div>
    </InnerLayout>
  );
}
